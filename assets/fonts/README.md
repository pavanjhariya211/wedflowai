# Inter, cut down for faster loading

These are the Inter fonts from `@expo-google-fonts/inter`, subset to the Latin,
punctuation, currency (including ₹) and arrow characters the app uses. Each file is
about 70 KB instead of about 340 KB, so the first screen appears sooner on slow
connections. Characters outside the subset fall back to the system font.

Inter is under the SIL Open Font License 1.1 (see `Inter-OFL.txt`), which allows
modified versions; Inter has no Reserved Font Name.

To regenerate after upgrading `@expo-google-fonts/inter` (needs `pip install fonttools`):

```sh
U="U+0000-00FF,U+0100-017F,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20A0-20CF,U+2190-21FF,U+2212,U+2215,U+2713,U+25CB,U+25CF,U+FEFF,U+FFFD"
for w in 400Regular 500Medium 600SemiBold; do
  pyftsubset node_modules/@expo-google-fonts/inter/$w/Inter_$w.ttf --unicodes="$U" --output-file=assets/fonts/Inter_$w.ttf
done
```
