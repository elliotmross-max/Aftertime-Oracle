#define _POSIX_C_SOURCE 200809L
#include <arpa/inet.h>
#include <errno.h>
#include <netdb.h>
#include <netinet/in.h>
#include <poll.h>
#include <pthread.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <sys/socket.h>
#include <sys/types.h>
#include <unistd.h>

#ifndef MSG_NOSIGNAL
#define MSG_NOSIGNAL 0
#endif

#define HEADER_CAP 65536
#define DEFAULT_PORT 7731
#define DEFAULT_MANAGER_PORT 7700
#define REDIRECT_PATH "/api/remote-ui/module-assets/aftertime-oracle/web_ui.html?schwungStandalone=1&tool=1"

static int listen_port = DEFAULT_PORT;
static int manager_port = DEFAULT_MANAGER_PORT;

static int parse_port(const char *name, int fallback) {
    const char *s = getenv(name);
    if (!s || !*s) return fallback;
    char *end = NULL;
    long value = strtol(s, &end, 10);
    return end && !*end && value > 0 && value < 65536 ? (int)value : fallback;
}

static int send_all(int fd, const void *data, size_t len) {
    const char *p = data;
    while (len) {
        ssize_t n = send(fd, p, len, MSG_NOSIGNAL);
        if (n < 0 && errno == EINTR) continue;
        if (n <= 0) return -1;
        p += (size_t)n;
        len -= (size_t)n;
    }
    return 0;
}

static void reply(int fd, int status, const char *reason, const char *type,
                  const char *body, const char *extra) {
    char out[2048];
    size_t n = strlen(body);
    int used = snprintf(out, sizeof out,
        "HTTP/1.1 %d %s\r\nContent-Type: %s\r\nContent-Length: %zu\r\n"
        "Cache-Control: no-store\r\nConnection: close\r\n%s\r\n%s",
        status, reason, type, n, extra ? extra : "", body);
    if (used > 0 && (size_t)used < sizeof out) (void)send_all(fd, out, (size_t)used);
}

static int header_end(const char *s, size_t n) {
    if (n < 4) return -1;
    for (size_t i = 3; i < n; i++)
        if (s[i - 3] == '\r' && s[i - 2] == '\n' && s[i - 1] == '\r' && s[i] == '\n')
            return (int)(i + 1);
    return -1;
}

static int header_value(const char *line, const char *name, char *out, size_t cap) {
    size_t name_len = strlen(name);
    if (strncasecmp(line, name, name_len) || line[name_len] != ':') return 0;
    const char *p = line + name_len + 1;
    while (*p == ' ' || *p == '\t') p++;
    size_t len = strcspn(p, "\r\n");
    if (len >= cap) len = cap - 1;
    memcpy(out, p, len);
    out[len] = 0;
    return 1;
}

static int contains_case(const char *text, const char *needle) {
    size_t n = strlen(needle);
    if (!n) return 1;
    for (const char *p = text; *p; p++)
        if (!strncasecmp(p, needle, n)) return 1;
    return 0;
}

static int is_upgrade(const char *head, int header_len) {
    char connection[128] = {0}, upgrade[128] = {0};
    const char *line = strstr(head, "\r\n");
    if (!line) return 0;
    line += 2;
    while (line < head + header_len - 2 && *line != '\r') {
        if (header_value(line, "Connection", connection, sizeof connection)) {}
        if (header_value(line, "Upgrade", upgrade, sizeof upgrade)) {}
        const char *next = strstr(line, "\r\n");
        if (!next) break;
        line = next + 2;
    }
    return upgrade[0] && contains_case(connection, "upgrade");
}

static int authorized_origin(const char *origin) {
    if (!origin[0]) return 1;
    char expected[128];
    snprintf(expected, sizeof expected, "http://move.local:%d", listen_port);
    return !strcasecmp(origin, expected);
}

static int connect_manager(void) {
    int fd = socket(AF_INET, SOCK_STREAM, 0);
    if (fd < 0) return -1;
    struct sockaddr_in addr;
    memset(&addr, 0, sizeof addr);
    addr.sin_family = AF_INET;
    addr.sin_port = htons((uint16_t)manager_port);
    addr.sin_addr.s_addr = htonl(0x7f000001u);
    if (connect(fd, (struct sockaddr *)&addr, sizeof addr) < 0) {
        close(fd);
        return -1;
    }
    return fd;
}

static int relay(int client, int upstream) {
    int open_client = 1, open_upstream = 1;
    while (open_client || open_upstream) {
        struct pollfd fds[2] = {
            { .fd = client, .events = open_client ? POLLIN : 0 },
            { .fd = upstream, .events = open_upstream ? POLLIN : 0 }
        };
        int ready = poll(fds, 2, -1);
        if (ready < 0 && errno == EINTR) continue;
        if (ready < 0) return -1;
        for (int i = 0; i < 2; i++) {
            if (!(fds[i].revents & (POLLIN | POLLHUP | POLLERR))) continue;
            int src = i == 0 ? client : upstream;
            int dst = i == 0 ? upstream : client;
            char buf[16384];
            ssize_t n = recv(src, buf, sizeof buf, 0);
            if (n > 0) {
                if (send_all(dst, buf, (size_t)n) < 0) {
                    open_client = open_upstream = 0;
                    break;
                }
            } else {
                if (i == 0) open_client = 0; else open_upstream = 0;
                (void)shutdown(dst, SHUT_WR);
            }
        }
    }
    return 0;
}

static void *serve_client(void *arg) {
    int client = *(int *)arg;
    free(arg);
    char input[HEADER_CAP + 1];
    size_t used = 0;
    int end = -1;
    while (used < HEADER_CAP && end < 0) {
        ssize_t n = recv(client, input + used, HEADER_CAP - used, 0);
        if (n < 0 && errno == EINTR) continue;
        if (n <= 0) { close(client); return NULL; }
        used += (size_t)n;
        end = header_end(input, used);
    }
    if (end < 0) {
        reply(client, 431, "Request Header Fields Too Large", "text/plain; charset=utf-8", "Request headers too large", NULL);
        close(client);
        return NULL;
    }
    input[used] = 0;
    char method[16] = {0}, path[4096] = {0}, version[16] = {0};
    if (sscanf(input, "%15s %4095s %15s", method, path, version) != 3) {
        reply(client, 400, "Bad Request", "text/plain; charset=utf-8", "Bad request", NULL);
        close(client);
        return NULL;
    }
    if (!strcmp(method, "GET") && !strcmp(path, "/")) {
        char extra[512];
        snprintf(extra, sizeof extra, "Location: %s\r\n", REDIRECT_PATH);
        reply(client, 302, "Found", "text/plain; charset=utf-8", "Opening AFTERTIME ORACLE Remote Studio", extra);
        close(client);
        return NULL;
    }
    if (!strcmp(method, "GET") && !strcmp(path, "/__aftertime/health")) {
        char body[192];
        snprintf(body, sizeof body, "{\"ok\":true,\"service\":\"aftertime-oracle\",\"port\":%d,\"manager_port\":%d}", listen_port, manager_port);
        reply(client, 200, "OK", "application/json", body, NULL);
        close(client);
        return NULL;
    }
    char origin[256] = {0};
    const char *line = strstr(input, "\r\n");
    if (line) {
        line += 2;
        while (line < input + end - 2 && *line != '\r') {
            if (header_value(line, "Origin", origin, sizeof origin)) break;
            const char *next = strstr(line, "\r\n");
            if (!next) break;
            line = next + 2;
        }
    }
    if (!authorized_origin(origin)) {
        reply(client, 403, "Forbidden", "text/plain; charset=utf-8", "Remote UI proxy accepts same-origin requests only", NULL);
        close(client);
        return NULL;
    }
    int upgrade = is_upgrade(input, end);
    int upstream = connect_manager();
    if (upstream < 0) {
        reply(client, 502, "Bad Gateway", "text/plain; charset=utf-8", "Move Manager is unavailable", NULL);
        close(client);
        return NULL;
    }
    char forwarded[HEADER_CAP + 1024];
    size_t out = 0;
    const char *first_end = strstr(input, "\r\n");
    if (!first_end) goto fail;
    size_t first_len = (size_t)(first_end - input) + 2;
    memcpy(forwarded, input, first_len);
    out = first_len;
    line = first_end + 2;
    while (line < input + end - 2 && *line != '\r') {
        const char *next = strstr(line, "\r\n");
        if (!next) goto fail;
        size_t len = (size_t)(next - line);
        char value[512] = {0};
        if (header_value(line, "Host", value, sizeof value)) {
            int n = snprintf(forwarded + out, sizeof forwarded - out, "Host: move.local:%d\r\n", manager_port);
            if (n < 0 || (size_t)n >= sizeof forwarded - out) goto fail;
            out += (size_t)n;
        } else if (header_value(line, "Origin", value, sizeof value)) {
            int n = snprintf(forwarded + out, sizeof forwarded - out, "Origin: http://move.local:%d\r\n", manager_port);
            if (n < 0 || (size_t)n >= sizeof forwarded - out) goto fail;
            out += (size_t)n;
        } else if (header_value(line, "Connection", value, sizeof value)) {
            const char *conn = upgrade ? "Connection: Upgrade\r\n" : "Connection: close\r\n";
            size_t n = strlen(conn);
            if (n >= sizeof forwarded - out) goto fail;
            memcpy(forwarded + out, conn, n);
            out += n;
        } else {
            if (len + 2 >= sizeof forwarded - out) goto fail;
            memcpy(forwarded + out, line, len + 2);
            out += len + 2;
        }
        line = next + 2;
    }
    if (out + 4 >= sizeof forwarded) goto fail;
    memcpy(forwarded + out, "\r\n", 2);
    out += 2;
    if (send_all(upstream, forwarded, out) < 0) goto fail;
    if (used > (size_t)end && send_all(upstream, input + end, used - (size_t)end) < 0) goto fail;
    (void)relay(client, upstream);
    close(upstream);
    close(client);
    return NULL;
fail:
    close(upstream);
    reply(client, 502, "Bad Gateway", "text/plain; charset=utf-8", "Could not forward request", NULL);
    close(client);
    return NULL;
}

int main(void) {
    listen_port = parse_port("AFTERTIME_PORT", DEFAULT_PORT);
    manager_port = parse_port("AFTERTIME_MANAGER_PORT", DEFAULT_MANAGER_PORT);
    signal(SIGPIPE, SIG_IGN);
    int server = socket(AF_INET, SOCK_STREAM, 0);
    if (server < 0) { perror("socket"); return 1; }
    int yes = 1;
    (void)setsockopt(server, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof yes);
    struct sockaddr_in addr;
    memset(&addr, 0, sizeof addr);
    addr.sin_family = AF_INET;
    addr.sin_port = htons((uint16_t)listen_port);
    addr.sin_addr.s_addr = htonl(0u);
    if (bind(server, (struct sockaddr *)&addr, sizeof addr) < 0 || listen(server, 32) < 0) {
        perror("aftertime-server listen");
        close(server);
        return 1;
    }
    for (;;) {
        int client = accept(server, NULL, NULL);
        if (client < 0 && errno == EINTR) continue;
        if (client < 0) continue;
        int *owned = malloc(sizeof *owned);
        if (!owned) { close(client); continue; }
        *owned = client;
        pthread_t thread;
        if (pthread_create(&thread, NULL, serve_client, owned) != 0) {
            free(owned);
            close(client);
            continue;
        }
        pthread_detach(thread);
    }
}
