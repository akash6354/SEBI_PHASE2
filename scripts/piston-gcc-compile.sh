#!/usr/bin/env bash
# DryRun patch of Piston's gcc compile script: identical to upstream, plus optional extra compiler
# flags read from a submitted file named "dryrun_flags" (used for -Wall -Wextra -fsanitize=...).
case "${PISTON_LANGUAGE}" in
    c)
        rename 's/$/\.c/' "$@" # Add .c extension
        EXTRA=""
        if [ -f dryrun_flags.c ]; then EXTRA=$(cat dryrun_flags.c); rm -f dryrun_flags.c; fi
        gcc -std=c11 $EXTRA *.c -lm
        ;;
    c++)
        rename 's/$/\.cpp/' "$@" # Add .cpp extension
        EXTRA=""
        if [ -f dryrun_flags.cpp ]; then EXTRA=$(cat dryrun_flags.cpp); rm -f dryrun_flags.cpp; fi
        g++ -std=c++17 $EXTRA *.cpp
        ;;
    d)
        rename 's/.code$/\.d/' "$@"
        gdc *.d
        ;;
    fortran)
        rename 's/.code$/\.f90/' "$@"
        gfortran *.f90
        ;;
    *)
        echo "How did you get here? (${PISTON_LANGUAGE})"
        exit 1
        ;;
esac

chmod +x a.out
