PPDK CommuniCare – missing picture symbol assets

1. Extract this ZIP.
2. Copy the 13 PNG files into: client/public/symbols/
3. Do not rename or overwrite your existing working PNG files.
4. Update the matching database records' imagePath values using imagePath-mapping.csv.
5. For Different (ID 47), reuse the existing client/public/symbols/different.png; no new image is needed.

All newly generated images are transparent PNGs normalized to 512x512.
Copying files alone will not fix the blank imagePath fields in the database.
