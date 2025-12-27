The Primeagen released a video about bubble sorting with a fancy color animation. I wanted to see if I could figure out how this works.

This tool lets you upload images and it will convert it to a pixel grid on a canvas at a predetermined size.

Each pixel's perceived brightness/luminance is calculated according to [rec601](https://en.wikipedia.org/wiki/Rec._601) and then on each pass each column's pixel is bubble sorted to the darker colors sink to the bottom.

demo deployed at https://bubble-rust.vercel.app/
