# Pet Booth - Retro Photo Booth

A retro-style virtual pet photo booth built with Next.js, React, and Tailwind CSS.

## Features

- 🎨 Retro monochrome design (black & white)
- 📸 Camera integration with webcam support
- 🐾 4 adorable pets: Cat, Corgi, Golden Retriever, and Rabbit
- ⏱️ Countdown timer before each photo
- ✨ Flash effect when taking photos
- 🎭 Dynamic pet positioning (different poses for each photo)
- 📥 Download photo strip as PNG
- 🔄 Retake functionality

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Camera**: react-webcam
- **Image Export**: html-to-image

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

## Usage

1. Click "Start" on the landing page
2. Select your favorite pet from the Pet Store
3. Allow camera permissions when prompted
4. Wait for the countdown (3... 2... 1...) and smile!
5. The app will automatically take 3 photos with different pet positions
6. View your photo strip and download it or retake

## Browser Compatibility

- Requires a modern browser with camera access support
- Works best in Chrome, Firefox, Safari, or Edge
- HTTPS required for camera access (or localhost)

## License

MIT

