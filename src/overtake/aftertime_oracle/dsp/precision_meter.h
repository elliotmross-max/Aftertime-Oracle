/* Block-based peak and RMS meters. Atomic centi-dB values cross the UI boundary. */
typedef struct {
    float envelope, power, hold;
    unsigned hold_frames;
    atomic_int peak_db, rms_db, hold_db;
} precision_meter_t;
static void precision_meter_init(precision_meter_t *m) {
    m->envelope=m->power=m->hold=0; m->hold_frames=0;
    atomic_init(&m->peak_db,-9000);atomic_init(&m->rms_db,-9000);atomic_init(&m->hold_db,-9000);
}
static int precision_db(float x) {
    return (int)lrintf(fmaxf(-90.0f,fminf(12.0f,20.0f*log10f(fmaxf(x,0.0000316228f))))*100);
}
static void precision_meter_update(precision_meter_t *m,float peak,float sum_squares,int samples,int frames) {
    float dt=(float)frames/44100.0f;
    float fall=expf(-dt/.18f);
    m->envelope=fmaxf(peak,m->envelope*fall);
    float target=samples>0?sum_squares/samples:0;
    m->power+= (1-expf(-dt/.30f))*(target-m->power);
    if(peak>=m->hold){m->hold=peak;m->hold_frames=33075;}
    else if(m->hold_frames>(unsigned)frames)m->hold_frames-=(unsigned)frames;
    else {m->hold_frames=0;m->hold=fmaxf(peak,m->hold*fall);}
    atomic_store(&m->peak_db,precision_db(m->envelope));
    atomic_store(&m->rms_db,precision_db(sqrtf(fmaxf(0,m->power))));
    atomic_store(&m->hold_db,precision_db(m->hold));
}
