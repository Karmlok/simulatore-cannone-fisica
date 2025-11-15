# Physics Cannon Simulator

Interactive web application for simulating projectile motion physics.

## Features
- Real-time trajectory calculation with physics engine
- Multiple launch traces with color-coded paths
- Smooth interactive animation with adjustable speed
- Data export to CSV/Excel format
- Physics formulas reference panel
- Responsive design for mobile and desktop

## Technologies
- **Backend**: Python Flask with input validation and logging
- **Frontend**: HTML5 Canvas for real-time rendering
- **JavaScript**: Modular architecture with error handling
- **Styling**: CSS3 with animations and responsive design
- **Deployment**: Gunicorn WSGI server

## Installation

### Prerequisites
- Python 3.11 or higher
- pip package manager

### Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd simulatore-cannone-fisica
```

2. Create and activate a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Configure environment variables (optional):
```bash
cp .env.example .env
# Edit .env with your preferred settings
```

5. Run the application:
```bash
python app.py
```

The application will be available at `http://localhost:5000`

## Configuration

Environment variables can be set in a `.env` file:

- `FLASK_DEBUG`: Enable/disable debug mode (default: `False`)
- `PORT`: Port to run the application (default: `5000`)
- `LOG_LEVEL`: Logging level - DEBUG, INFO, WARNING, ERROR, CRITICAL (default: `INFO`)

## Code Quality Improvements

This codebase includes several improvements:

### Backend (app.py)
- ✅ Input validation for velocity and angle parameters
- ✅ Comprehensive error handling with specific error types
- ✅ Logging system for debugging and monitoring
- ✅ Environment-based configuration
- ✅ Docstrings for all functions
- ✅ Security: request size limits and proper error responses

### Frontend (script.js)
- ✅ Configuration object for constants (no magic numbers)
- ✅ Helper functions to eliminate code duplication
- ✅ Improved error handling with user-friendly messages
- ✅ JSDoc comments for better code documentation
- ✅ Modular function structure

### Infrastructure
- ✅ Proper `.gitignore` for Python projects
- ✅ Fixed `Procfile` naming for deployment platforms
- ✅ Environment variable management with python-dotenv
- ✅ Organized requirements.txt with comments

## Usage

1. **Adjust Parameters**: Use the sliders to set initial velocity (m/s) and launch angle (degrees)
2. **Launch**: Click "🚀 LANCIA!" to calculate and animate the trajectory
3. **Multiple Traces**: Launch multiple times to compare different trajectories
4. **Animation Control**: Adjust animation speed or pause/play during flight
5. **Export Data**: Click "📁 ESPORTA EXCEL" to download all launch data as CSV

## Physics Formulas

The simulator uses these kinematic equations:

- **Velocity Components**: Vₓ = V₀ cos(θ), Vᵧ = V₀ sin(θ)
- **Flight Time**: T = 2Vᵧ/g
- **Range**: R = VₓT = V₀² sin(2θ)/g
- **Maximum Height**: H = Vᵧ²/(2g)
- **Trajectory**: x(t) = VₓT, y(t) = VᵧT - ½gt²

Where g = 9.81 m/s² (gravitational acceleration)

## Educational Purpose
Designed for high school physics education to demonstrate parabolic motion concepts interactively.

## License
Educational use - see source for details.
