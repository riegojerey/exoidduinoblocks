## ExoBlocks 1.1.0

### New
- Redesigned interface: board, port and Upload in the top bar; project toolbar with New, Examples, Open, Save, Undo, Redo and Tidy up; resizable code panel; status bar.
- Serial Monitor: connect, choose the baud rate, send lines to the board. Works in the desktop app and in Chrome or Edge (Web Serial). It releases the port during an upload and reconnects afterwards.
- Examples menu: Blink, Button and LED, Potentiometer dimmer, Servo sweep, Night light, Obstacle-avoiding robot, Serial counter.
- Block search ("Find a block").
- Copy code button, keyboard shortcuts (Ctrl+S save, Ctrl+U upload).
- More boards: Arduino Nano with the new bootloader, Leonardo, Nano Every.

### Fixed
- Servo, L298N, stepper, encoder and ultrasonic blocks started on pin 0, the USB serial line. They now default to usable pins (servo 9, L298N 5/4/7 and 6/8/12, encoder 2/3, ultrasonic 10/11, stepper 8-11).
- Upload used a board guessed from the USB chip instead of the board you selected (Uno clones were flashed as a Nano).
- Before uploading, the app killed every Windows process whose command line mentioned the COM port. It now only closes its own Serial Monitor.
- switch/case emitted `break;` twice; generated code is now consistently indented.
- New and Examples ask before replacing your blocks.
- Removed a leftover test block and duplicate block definitions.

### Install
Download **ExoBlocks Setup 1.1.0.exe** (installer) or **ExoBlocks-1.1.0-portable.exe** (no install). Windows may warn that the app is from an unknown publisher because it is not code signed yet: choose More info > Run anyway.
