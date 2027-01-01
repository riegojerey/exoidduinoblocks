# ExoBlocks

<div align="center">
  <img src="img/exoblocks.png" alt="ExoBlocks with the obstacle-avoiding robot example open" width="900"/>
</div>

**Try it in your browser:** [riegojerey.github.io/exoidduinoblocks](https://riegojerey.github.io/exoidduinoblocks/) · **Windows app:** [latest release](https://github.com/riegojerey/exoidduinoblocks/releases/latest)

## 🚀 Overview

ExoBlocks is a web-based visual programming environment for Arduino, making it easy for beginners to learn programming while providing advanced features for experienced users. Create Arduino sketches using drag-and-drop blocks, similar to Scratch but specifically designed for Arduino development.

## ✨ Features

- 🎨 **Visual Block Programming**: Drag-and-drop interface for Arduino programming
- 🔌 **Arduino-Specific Blocks**: 
  - Digital & Analog I/O
  - Serial Communication
  - Time Functions
  - Motor Controls (DC, Servo, Stepper)
  - Sensors from common starter kits: push button, touch (TTP223), PIR motion, IR obstacle, line tracker, ultrasonic (HC-SR04), DHT11/DHT22, DS18B20, LM35/TMP36, light (LDR), sound, soil moisture, water level, flame, potentiometer, joystick, IR remote
  - PID Control
- 🛠️ **Advanced Features**:
  - Custom Function Creation
  - Variable Management
  - Preprocessor Directives
  - Switch/Case Statements
- 📝 **Real-time Code Generation**: See your blocks converted to Arduino code instantly
- ⬆️ **One-click Upload** (desktop app): compiles and uploads with a bundled Arduino CLI, works offline
- 🖥️ **Serial Monitor**: in the desktop app, and in Chrome or Edge through Web Serial
- 📚 **Examples**: Blink, button and LED, potentiometer dimmer, servo sweep, night light, thermometer (DHT11), plant watering alert, motion alarm, IR remote codes, obstacle-avoiding robot, line follower, serial counter
- 🔎 **Block search**, undo and redo, copy code, export `.ino`, save and open projects
- 🧩 **Boards**: Arduino Uno, Nano (new and old bootloader), Mega 2560, Leonardo

## 🌟 From Simple to Complex

ExoBlocks scales with your needs:

### Simple Projects
Perfect for beginners starting with basic Arduino concepts:
- LED control
- Button inputs
- Simple sensor readings
- Basic motor control

### Complex Projects
Powerful enough for advanced applications: motor control with sensor feedback, PID loops, your own functions and switch/case logic.

## 🚀 Getting Started

ExoBlocks runs in two ways:

- **In the browser** (no install): open [riegojerey.github.io/exoidduinoblocks](https://riegojerey.github.io/exoidduinoblocks/) or `index.html`. Build programs, export the `.ino` code for the Arduino IDE, and use the Serial Monitor (Chrome or Edge).
- **As the Windows desktop app**: download the installer or portable EXE from the [releases page](https://github.com/riegojerey/exoidduinoblocks/releases/latest). Everything the browser version does, plus compiling and uploading to the board through a bundled Arduino CLI (works offline).

### Keyboard shortcuts

| Keys | Action |
|---|---|
| Ctrl+S | Save the project |
| Ctrl+U | Upload (desktop app) |
| Ctrl+Z / Ctrl+Y | Undo / redo |
| Delete | Delete the selected block |

### Build the desktop app (Windows)

Requirements: Windows 10/11 x64, [Node.js](https://nodejs.org/) 22.12 or newer, and an internet connection for the first build.

```powershell
git clone https://github.com/riegojerey/exoidduinoblocks.git
cd exoidduinoblocks
powershell -ExecutionPolicy Bypass -File .\setup.ps1
```

`setup.ps1` installs the npm packages from `package-lock.json`, downloads Arduino CLI (pinned version, checksum verified) into `arduino-data/`, installs the `arduino:avr` core and the libraries the blocks use into `arduino-data/`, and builds the installer and the portable EXE into `dist/`.

For development, after `setup.ps1` has prepared `arduino-data/` once, run `npm start`.

Releases are built by GitHub Actions (`.github/workflows/release.yml`) on a Windows runner: pushing a tag such as `v1.1.0` builds both EXEs and publishes them as a GitHub release.

### Tests

```bash
npm ci
npx playwright-core install chromium
npm test
```

`npm test` generates code for every toolbox block, sample program and example (`tests/codegen.test.mjs`) and drives the page with real mouse and keyboard input (`tests/ui.test.mjs`). CI also compiles every generated sketch for every supported board.

### Start Building

- Drag blocks from the toolbox
- Connect them to create your program
- Upload from the desktop app, or export the generated code to the Arduino IDE

## 🔧 Block Categories

- **Setup**: Arduino initialization and pin configuration
- **Input/Output**: Digital and analog I/O operations
- **Time**: Delays and timing functions
- **Motors**: DC, Servo, and Stepper motor controls
- **Sensors**: Various sensor integration blocks
- **Logic**: Control flow and decision making
- **Math**: Mathematical operations and calculations
- **Functions**: Custom function creation
- **Variables**: Variable management
- **Preprocessor**: #define and other directives
- **PID Control**: PID controller blocks

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

## 🌟 Open Source

ExoBlocks is proudly open source! This means:

- 🔓 **Free to Use**: Anyone can use, modify, and distribute the software
- 👥 **Community Driven**: Built and improved by developers worldwide
- 🔍 **Transparent**: All code is open for review and improvement
- 🛠️ **Extensible**: Easy to extend and customize for your needs

We believe in the power of open source to create better software through collaboration. Whether you're a developer, educator, or Arduino enthusiast, you're welcome to contribute to making ExoBlocks even better!

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with [Blockly](https://developers.google.com/blockly)
- Inspired by [Arduino](https://www.arduino.cc/) and [Scratch](https://scratch.mit.edu/)
- Special thanks to the open-source community

---
<div align="center">
  Made with ❤️ by Exoid Robotics
</div>

## File Structure

* `index.html`: The main HTML file for the user interface (also the toolbox definition).
* `electron/main.js`: Electron main process: serial ports, board detection, compile and upload through Arduino CLI.
* `electron/preload.js`: The only bridge between the page and the main process (the page has no Node access).
* `setup.ps1`: Windows build script (npm packages, Arduino CLI, AVR core, libraries, installer).
* `download_deps.ps1`: Refreshes the front-end libraries in `libs/` (Blockly, Prism, Font Awesome).
* `style.css`: Styling.
* `app.js`: Initialization, the UI (toolbar, block search, examples, Serial Monitor, upload), board pin lists, base block definitions (Structure, IO, Time, Serial, Blink).
* `examples.js`: The programs in the Examples menu.
* `app_sensors_kit.js` and `libs/generator/sensors_kit.js`: Starter-kit sensor blocks and their code. Each block sets up its own pin and library, so one block is enough to read a sensor.
* `app_motors.js`: JavaScript file containing visual definitions for Motor blocks (L298N, Servo, Stepper).
* `app_sensor.js`: JavaScript file containing visual definitions for Sensor blocks (Light, Potentiometer, Ultrasonic, Encoder).
* `libs/generator/`: Folder containing JavaScript files for Arduino code generation logic, split by category:
    * `arduino_generator_init.js`: Core generator setup.
    * `structure.js`: Generators for `setup()` and `loop()`.
    * `logic.js`, `loops.js`, `math.js`, `text.js`, `variables.js`, `procedures.js`: Generators for standard Blockly categories.
    * `arduino_io.js`: Generators for standard Arduino Input/Output blocks.
    * `arduino_time.js`: Generators for Arduino time/delay blocks.
    * `arduino_serial.js`: Generators for Arduino serial communication blocks.
    * `sensors.js`, `ultrasonic.js`, `encoder.js`: Generators for sensor blocks.
    * `l298n.js`, `servo.js`, `stepper.js`: Generators for motor blocks.
    * `blink.js`: Generator for the custom blink block.

## Dependencies

* **Front end** (committed in `libs/`): Blockly 13.5.1, Prism 1.30.0, Font Awesome Free 6.7.2.
* **Desktop app**: Electron 45, serialport 13, electron-builder 26, Arduino CLI 1.6.1 with the `arduino:avr` core.
* **Arduino libraries** used by the generated code (installed into the desktop app by `setup.ps1`; install them yourself in the Arduino IDE when you export code):
    * `NewPing` (Ultrasonic Sensor)
    * `Servo`
    * `Stepper`
    * `Encoder` (by Paul Stoffregen)
    * `PID` (PID_v1 by Brett Beauregard)
    * `DHT sensor library` and `Adafruit Unified Sensor` (DHT11/DHT22)
    * `OneWire` and `DallasTemperature` (DS18B20)
    * `IRremote` (IR remote receiver)

## Browser version limits

The browser version cannot compile or upload. Use **Export .ino** (or **Copy**) and upload it with the Arduino IDE or Arduino CLI, or use the desktop app. The Serial Monitor in the browser needs Chrome or Edge on a computer (Web Serial).

## Future Plans (Ideas)

* Nano Every and ESP32 support. Each needs its own compiler (about 200 MB installed for Nano Every, several hundred MB for ESP32), so they should be optional downloads rather than part of the installer.
* Output blocks for common kit parts: buzzer (tone), RGB LED, I2C LCD, NeoPixel.
* A code signing certificate for the Windows installer.

