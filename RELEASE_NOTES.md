## ExoBlocks 1.2.0

### New sensor blocks
Blocks for the sensors found in most Arduino starter kits. Each block only needs the pin it is wired to: the pin mode, library and setup code are added automatically, and the tooltip explains the wiring.

- Push button (uses the internal pull-up: wire the button between the pin and GND)
- Touch sensor (TTP223)
- PIR motion sensor (HC-SR501)
- IR obstacle sensor (FC-51)
- Line tracking sensor (TCRT5000)
- Temperature and humidity: DHT11 / DHT22, DS18B20 waterproof probe, LM35 / TMP36
- Sound level, soil moisture (percent or raw), water level, flame sensor
- Joystick: direction (up, down, left, right, middle) and position (-100 to 100)
- IR remote: "button pressed" and "button code"

Sensors are grouped in the toolbox (buttons, motion, temperature, light/sound/water, joystick, IR remote) and can be found with Find a block.

### New examples
Thermometer (DHT11), Plant watering alert, Motion alarm, IR remote codes, Line follower.

### Fixed
- Function call and return blocks with an empty input produced `null`, which is not valid Arduino code; they now use `0`.

### Install
Download **ExoBlocks Setup 1.2.0.exe** (installer) or **ExoBlocks-1.2.0-portable.exe** (no install). Windows may warn that the app is from an unknown publisher because it is not code signed yet: choose More info > Run anyway.

---

## ExoBlocks 1.1.0

### New
- Redesigned interface: board, port and Upload in the top bar; project toolbar with New, Examples, Open, Save, Undo, Redo and Tidy up; resizable code panel; status bar.
- Serial Monitor: connect, choose the baud rate, send lines to the board. Works in the desktop app and in Chrome or Edge (Web Serial). It releases the port during an upload and reconnects afterwards.
- Examples menu: Blink, Button and LED, Potentiometer dimmer, Servo sweep, Night light, Obstacle-avoiding robot, Serial counter.
- Block search ("Find a block").
- Copy code button, keyboard shortcuts (Ctrl+S save, Ctrl+U upload).
- More boards: Arduino Nano with the new bootloader, Leonardo.

### Fixed
- Servo, L298N, stepper, encoder and ultrasonic blocks started on pin 0, the USB serial line. They now default to usable pins (servo 9, L298N 5/4/7 and 6/8/12, encoder 2/3, ultrasonic 10/11, stepper 8-11).
- Upload used a board guessed from the USB chip instead of the board you selected (Uno clones were flashed as a Nano).
- Before uploading, the app killed every Windows process whose command line mentioned the COM port. It now only closes its own Serial Monitor.
- switch/case emitted `break;` twice; generated code is now consistently indented.
- New and Examples ask before replacing your blocks.
- Removed a leftover test block and duplicate block definitions.

### Install
Download **ExoBlocks Setup 1.1.0.exe** (installer) or **ExoBlocks-1.1.0-portable.exe** (no install). Windows may warn that the app is from an unknown publisher because it is not code signed yet: choose More info > Run anyway.
