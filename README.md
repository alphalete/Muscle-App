# MuscleMap - Interactive 3D Anatomy

🦴 **Interactive 3D muscle anatomy visualization and exercise database**

![MuscleMap Preview](https://img.shields.io/badge/Tech-Next.js%20%2B%20Three.js-blue)
![PWA Ready](https://img.shields.io/badge/PWA-Ready-green)
![Mobile Friendly](https://img.shields.io/badge/Mobile-Friendly-orange)

## 🌟 Features

### 🎯 Interactive 3D Model
- **Clickable Muscles**: Click on any muscle to learn detailed anatomy and exercises
- **3D Controls**: Rotate, zoom, and pan around the human body model
- **Front/Back Toggle**: Switch between front and back anatomical views
- **Muscle Highlighting**: Visual feedback on hover and selection

### 💪 Exercise Database
- **Comprehensive Exercises**: Bodyweight and resistance training exercises
- **Categorized by Difficulty**: Beginner, intermediate, and advanced levels
- **Step-by-Step Instructions**: Detailed workout guidance with tips
- **Equipment Lists**: Know exactly what you need for each exercise

### 🔍 Smart Search
- **Real-time Search**: Find muscles by name or scientific name
- **Auto-complete**: Dropdown suggestions with visual muscle colors
- **Instant Selection**: Click suggestions to directly view muscle information

### 📱 Modern UX
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile
- **PWA Ready**: Can be installed as a standalone app
- **Bookmark System**: Save favorite muscles for quick access
- **Dark Theme**: Easy on the eyes with professional styling

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Yarn package manager

### Installation

1. **Clone & Install**
```bash
cd musclemap
yarn install
```

2. **Start Development Server**
```bash
yarn dev
```

3. **Open in Browser**
```
http://localhost:3000
```

### Production Build
```bash
yarn build
yarn start
```

## 🛠️ Tech Stack

- **Framework**: Next.js 14 with App Router
- **3D Graphics**: Three.js + React Three Fiber
- **UI Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS
- **3D Controls**: @react-three/drei for camera controls
- **Icons**: Lucide React
- **PWA**: Service Worker + Web App Manifest

## 📊 Project Structure

```
musclemap/
├── app/                 # Next.js App Router
│   ├── globals.css     # Global styles
│   ├── layout.tsx      # Root layout with PWA meta
│   └── page.tsx        # Main application page
├── components/         # React components
│   ├── Scene3D.tsx     # 3D canvas setup
│   ├── HumanModel.tsx  # 3D muscle geometry
│   ├── MuscleModal.tsx # Muscle information modal
│   ├── SearchBar.tsx   # Search functionality
│   └── ViewToggle.tsx  # Front/back view controls
├── data/              # Static data
│   └── muscles.json   # Muscle and exercise database
├── types/             # TypeScript definitions
│   └── anatomy.ts     # Muscle and exercise types
└── public/           # Static assets
    ├── manifest.json # PWA manifest
    └── sw.js        # Service worker
```

## 🎮 How to Use

1. **Explore the 3D Model**
   - Use mouse to rotate and zoom around the body
   - Click on colored muscle groups to learn more

2. **Search for Muscles**  
   - Type muscle names in the search bar
   - Click suggestions to jump to specific muscles

3. **View Muscle Information**
   - Click muscles to open detailed modal
   - Switch between "Information" and "Exercises" tabs
   - Bookmark muscles for quick access later

4. **Toggle Views**
   - Use Front/Back buttons to see different muscle groups
   - Model smoothly animates between views

## 📚 Muscle Database

Currently includes **6 major muscle groups**:

| Muscle | Scientific Name | Exercises | Group |
|--------|----------------|-----------|-------|
| Biceps Brachii | *Biceps brachii* | 2 exercises | Upper |
| Pectoralis Major | *Pectoralis major* | 2 exercises | Upper |  
| Quadriceps Femoris | *Quadriceps femoris* | 2 exercises | Lower |
| Triceps Brachii | *Triceps brachii* | 2 exercises | Upper |
| Deltoids | *Deltoideus* | 2 exercises | Upper |
| Latissimus Dorsi | *Latissimus dorsi* | 2 exercises | Upper |

Each muscle includes:
- ✅ Anatomical description and function
- ✅ Origin and insertion points  
- ✅ Bodyweight and resistance exercises
- ✅ Step-by-step exercise instructions
- ✅ Pro tips and equipment requirements

## 🔧 Customization

### Adding New Muscles
1. Edit `/data/muscles.json`
2. Add new muscle object with required fields
3. Update 3D positioning in `/components/HumanModel.tsx`

### Styling Changes
- Global styles: `/app/globals.css`
- Component styles: Inline Tailwind classes
- 3D materials: Three.js material properties

### Exercise Database
Exercises include:
- **Type**: `bodyweight` or `resistance`
- **Difficulty**: `beginner`, `intermediate`, `advanced`
- **Instructions**: Step-by-step array
- **Tips**: Helpful guidance array
- **Equipment**: Required equipment list

## 🌐 PWA Features

- **Installable**: Add to home screen on mobile/desktop
- **Offline Ready**: Service worker caches essential files
- **Fast Loading**: Optimized bundle with tree shaking
- **Native Feel**: Full-screen mode without browser UI

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -m 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit pull request

## 📝 License

MIT License - feel free to use this project for learning and development!

## 🎯 Future Roadmap

- [ ] **More Muscles**: Expand to complete human anatomy
- [ ] **Exercise Videos**: Add demonstration animations  
- [ ] **3D Model Upgrade**: Replace boxes with actual muscle meshes
- [ ] **Voice Search**: "Show me chest exercises"
- [ ] **Workout Builder**: Create custom workout routines
- [ ] **Progress Tracking**: Log workouts and track improvements

---

**Built with ❤️ using Next.js, Three.js, and modern web technologies**

*Perfect for fitness enthusiasts, students, and healthcare professionals!*