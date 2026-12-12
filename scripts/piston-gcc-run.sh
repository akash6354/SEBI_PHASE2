#!/usr/bin/env bash
# DryRun patch of Piston's gcc run script: disables ASLR for the program (setarch -R) so that
# AddressSanitizer works on kernels with high mmap randomisation (vm.mmap_rnd_bits=32).
shift # Discard main filename
if command -v setarch >/dev/null 2>&1; then
    exec setarch "$(uname -m)" -R ./a.out "$@"
fi
exec ./a.out "$@"
