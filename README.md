# Cabineato

A parametric web application for generating "rough and ready" cabinetry and utility furniture, optimized for CNC workflows. Built with a "no muss" ethos focused on speed and function over form.

## Features

- **Parametric Cabinet Generation**: Configure dimensions, materials, carcass joints, stretchers, doors, drawers, shelves, and toe kicks
- **CNC-Ready Multi-Layer Export**: SVG and DXF grouped by CAM operation (`OUTSIDE_CUT`, `DRILL_3MM`, `DRILL_4MM`, `DRILL_5MM`, `DRILL_8MM`, `DRILL_35MM`, `COUNTERSINK`, `POCKET_DADO`)
- **Sheet Nesting**: FFDH bin packing across 4'×4', 4'×8', or custom CNC beds with rotation-aware SVG/DXF export
- **3D Preview**: Real-time Three.js visualization with exploded view, toe-kick notch geometry, and Cut List click-to-highlight
- **System 32 & Euro Hinges**: 5mm shelf pin holes at 32mm spacing, 35mm hinge cup bores, and mirrored side-panel handedness
- **Dogbone Fillets**: Automatic corner relief for CNC routing
- **Presets & Persistence**: Quick cabinet presets, `localStorage` auto-save, JSON config save/load, and Markdown cut list export

### Shelf Options
- **Adjustable Shelves**: System 32 pin holes for repositionable shelves
- **Fixed Shelves**: Dados routed into side panels for permanent shelves
- **Shelf Runners**: Mounting holes for wooden shelf support strips

### Pre-drill Options
- **Assembly Pre-drills**: Pilot holes with optional countersinks for carcass assembly
- **Drawer Slide Pre-drills**: Mounting holes for drawer slides
- **Drawer Pull Holes**: Single or double holes for knobs/bar pulls (64mm-160mm spacing)

### Material Support
- Primary material thickness for carcass panels
- Secondary material settings for back panels, drawer bottoms, and fixed shelves
- Automatic dado width matching to target material thickness

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS 4
- **Geometry**: Maker.js
- **3D Rendering**: Three.js via React Three Fiber + Drei
- **Testing**: Vitest

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

Open [http://localhost:3000](http://localhost:3000) to use the application.

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
├── components/             # React components
│   ├── ParameterForm.tsx   # Configuration input form
│   ├── Preview3D.tsx       # Three.js 3D preview
│   ├── CutList.tsx         # Cut list display
│   └── ExportPanel.tsx     # Export buttons
├── lib/
│   ├── geometry/           # Geometry engine
│   │   ├── assembly.ts     # Main assembly builder
│   │   ├── carcass.ts      # Carcass generation + predrills
│   │   ├── shelves.ts      # Shelf pins, dados, runners
│   │   ├── drawers.ts      # Drawer boxes + pull holes
│   │   ├── backPanel.ts    # Back panel generation
│   │   └── dogbone.ts      # Corner fillets
│   ├── export/             # Export modules
│   │   ├── svg.ts          # SVG export
│   │   ├── dxf.ts          # DXF export
│   │   └── cutlist.ts      # Cut list markdown
│   └── types/              # TypeScript types & constants
└── hooks/                  # React hooks
```

## CNC Layer Convention

Exports follow Vectric-compatible layer naming:

| Layer | Purpose |
|-------|---------|
| `OUTSIDE_CUT` | External boundaries for through-cutting |
| `DRILL_3MM` | 3mm pilot & hinge plate holes |
| `DRILL_4MM` | 4mm slide & runner mounting holes |
| `DRILL_5MM` | 5mm shelf pin (System 32) & pull holes |
| `DRILL_8MM` | 8mm hardware & peg socket bores |
| `DRILL_35MM` | 35mm Euro hinge cup bores |
| `COUNTERSINK` | 82° / 90° countersink recesses |
| `POCKET_DADO` | Closed vectors for dados, rabbets, and undercuts |

## Cabinet Features

### Carcass Construction
- Butt joint construction (top/bottom captured between sides)
- Automatic width deduction: `Width - (2 × Material Thickness)`
- Optional toe kick notches
- Assembly pre-drill holes with optional countersinks

### Shelving
- **Adjustable**: System 32 shelf pin holes (5mm diameter, 32mm spacing)
- **Fixed**: Dados routed to match shelf material thickness
- **Runners**: Mounting holes for wooden shelf support strips
- Configurable front/rear setback for all types

### Back Panel
- Applied (nailed to rear) or inset (in dado) options
- Configurable thickness and dado depth
- Dado width matches back panel material

### Drawers
- Ball-bearing slide clearance (12.7mm per side)
- Full overlay fronts
- Dado-joined bottoms (width matches material)
- Pre-drill options for drawer pulls (single/double hole)
- Slide mounting hole pre-drills

## License

MIT
