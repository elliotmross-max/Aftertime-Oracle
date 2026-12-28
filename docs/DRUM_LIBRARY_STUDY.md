# Drum and sample library workflow study

This page describes the local-library audit method and the product-facing design implications. User-owned audio is not included in this repository, and sample filenames or private folder paths are not published here.

## Organizing a mixed sample collection

A large sample library can contain one-shots, complete loops, pitched multisamples, instrument recordings, alternate takes and files whose names are incomplete or misleading. Import should therefore combine filename hints with audio analysis and let the user correct the result.

A useful workflow is:

1. Select a folder or a folder of kit folders.
2. Scan durations, channel count, sample rate, peak, RMS, onset pattern and pitch stability.
3. Suggest roles such as kick, snare, hat, percussion, loop, pitched note or unknown; keep a manual correction control.
4. Detect whether a folder is a multisample set by checking note names, pitch progression and repeated timbre across files.
5. Offer one-shot pad mapping for drums, note-based mapping for pitched samples, and transient or beat-grid slicing for breaks.
6. Preview only on explicit audition or pad press. Scrolling the list must stay silent.
7. Save the resulting rack with pad order, sample references, trims, envelopes, filters and pad effects.

Path labels are clues, not truth. A good importer should show the waveform and proposed mapping before loading a whole folder.

## Current module limits

The current Sample Rack supports a user-selected audio file, region trimming, transient or grid slices and mapping slices to pads. Audio In can record into the Sample Rack or the track looper. It is not a first-class sustained multisample instrument yet. The Move sample transfer requires the local relay and configured SSH access. The application does not bundle the user’s private sample collection.

Automated tests check file decoding, sample transfer messages, slice generation and pad mapping logic. They do not verify the quality of the user’s library classification or a full multisample key map. Those are open usability and acceptance tasks.
