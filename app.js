/**
 * ExoBlocks: Blockly editor for Arduino.
 *
 * Runs in two places:
 *  - the browser (GitHub Pages): build programs, see and export the code,
 *    and use the Serial Monitor through Web Serial (Chrome/Edge);
 *  - the desktop app (Electron): also compile and upload through the bundled
 *    Arduino CLI. electron/preload.js exposes window.exoBridge for that.
 *
 * Block visuals live in app_*.js and libs/generator/*.js, code generators in
 * libs/generator/*.js, example programs in examples.js.
 */
'use strict';

const APP_VERSION = '1.1.0';
const WORKSPACE_VERSION = '1.0';
const STORAGE_KEY = 'arduinoWorkspace';
const SIDE_WIDTH_KEY = 'exoblocks.sideWidth';

const bridge = (window.exoBridge && window.exoBridge.isElectron) ? window.exoBridge : null;
const isDesktop = !!bridge;

let workspace = null;
let selectedBoard = 'uno';
let currentCode = '';

// --- Boards ---
const BOARDS = {
    uno: { name: 'Arduino Uno', fqbn: 'arduino:avr:uno' },
    nano: { name: 'Arduino Nano', fqbn: 'arduino:avr:nano' },
    nano_old: { name: 'Arduino Nano (old bootloader)', fqbn: 'arduino:avr:nano:cpu=atmega328old' },
    mega: { name: 'Arduino Mega 2560', fqbn: 'arduino:avr:mega' },
    leonardo: { name: 'Arduino Leonardo', fqbn: 'arduino:avr:leonardo' },
    nano_every: { name: 'Arduino Nano Every', fqbn: 'arduino:megaavr:nona4809' }
};

function getBoardFqbn(boardId) {
    return (BOARDS[boardId] || BOARDS.uno).fqbn;
}

// --- Board Pin Definitions ---
const boardPins = {
    uno: {
        digital: [["0 (RX)", "0"], ["1 (TX)", "1"], ["2", "2"], ["3 (PWM)", "3"], ["4", "4"], ["5 (PWM)", "5"], ["6 (PWM)", "6"], ["7", "7"], ["8", "8"], ["9 (PWM)", "9"], ["10 (PWM)", "10"], ["11 (PWM)", "11"], ["12", "12"], ["13 (LED)", "13"], ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], ["A3", "A3"], ["A4", "A4"], ["A5", "A5"]],
        pwm: [ ["3", "3"], ["5", "5"], ["6", "6"], ["9", "9"], ["10", "10"], ["11", "11"] ],
        analog: [ ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], ["A3", "A3"], ["A4", "A4"], ["A5", "A5"] ]
    },
    nano: { // Often same as Uno
        digital: [["0 (RX)", "0"], ["1 (TX)", "1"], ["2", "2"], ["3 (PWM)", "3"], ["4", "4"], ["5 (PWM)", "5"], ["6 (PWM)", "6"], ["7", "7"], ["8", "8"], ["9 (PWM)", "9"], ["10 (PWM)", "10"], ["11 (PWM)", "11"], ["12", "12"], ["13 (LED)", "13"], ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], ["A3", "A3"], ["A4", "A4"], ["A5", "A5"], ["A6", "A6"], ["A7", "A7"]],
        pwm: [ ["3", "3"], ["5", "5"], ["6", "6"], ["9", "9"], ["10", "10"], ["11", "11"] ],
        analog: [ ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], ["A3", "A3"], ["A4", "A4"], ["A5", "A5"], ["A6", "A6"], ["A7", "A7"] ] // Nano has more analog inputs
    },
    // Arduino Leonardo (ATmega32u4)
    leonardo: {
        digital: [["0 (RX)", "0"], ["1 (TX)", "1"], ["2 (SDA)", "2"], ["3 (PWM/SCL)", "3"], ["4", "4"], ["5 (PWM)", "5"], ["6 (PWM)", "6"], ["7", "7"], ["8", "8"], ["9 (PWM)", "9"], ["10 (PWM)", "10"], ["11 (PWM)", "11"], ["12", "12"], ["13 (PWM/LED)", "13"], ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], ["A3", "A3"], ["A4", "A4"], ["A5", "A5"]],
        pwm: [ ["3", "3"], ["5", "5"], ["6", "6"], ["9", "9"], ["10", "10"], ["11", "11"], ["13", "13"] ],
        analog: [ ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], ["A3", "A3"], ["A4", "A4"], ["A5", "A5"] ]
    },
    // Arduino Nano Every (ATmega4809): PWM on 3, 5, 6, 9, 10
    nano_every: {
        digital: [["0 (RX)", "0"], ["1 (TX)", "1"], ["2", "2"], ["3 (PWM)", "3"], ["4", "4"], ["5 (PWM)", "5"], ["6 (PWM)", "6"], ["7", "7"], ["8", "8"], ["9 (PWM)", "9"], ["10 (PWM)", "10"], ["11", "11"], ["12", "12"], ["13 (LED)", "13"], ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], ["A3", "A3"], ["A4", "A4"], ["A5", "A5"], ["A6", "A6"], ["A7", "A7"]],
        pwm: [ ["3", "3"], ["5", "5"], ["6", "6"], ["9", "9"], ["10", "10"] ],
        analog: [ ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], ["A3", "A3"], ["A4", "A4"], ["A5", "A5"], ["A6", "A6"], ["A7", "A7"] ]
    },
    mega: {
        digital: [
            ["0 (RX)", "0"], ["1 (TX)", "1"], ["2 (PWM)", "2"], ["3 (PWM)", "3"], ["4 (PWM)", "4"], ["5 (PWM)", "5"], ["6 (PWM)", "6"], ["7 (PWM)", "7"], ["8 (PWM)", "8"], ["9 (PWM)", "9"], ["10 (PWM)", "10"], ["11 (PWM)", "11"], ["12 (PWM)", "12"], ["13 (PWM/LED)", "13"],
            ["14 (TX3)", "14"], ["15 (RX3)", "15"], ["16 (TX2)", "16"], ["17 (RX2)", "17"], ["18 (TX1)", "18"], ["19 (RX1)", "19"], ["20 (SDA)", "20"], ["21 (SCL)", "21"],
            ["22", "22"], ["23", "23"], ["24", "24"], ["25", "25"], ["26", "26"], ["27", "27"], ["28", "28"], ["29", "29"], ["30", "30"], ["31", "31"], ["32", "32"], ["33", "33"], ["34", "34"], ["35", "35"], ["36", "36"], ["37", "37"], ["38", "38"], ["39", "39"], ["40", "40"], ["41", "41"], ["42", "42"], ["43", "43"],
            ["44 (PWM)", "44"], ["45 (PWM)", "45"], ["46 (PWM)", "46"], ["47", "47"], ["48", "48"], ["49", "49"], ["50 (MISO)", "50"], ["51 (MOSI)", "51"], ["52 (SCK)", "52"], ["53 (SS)", "53"],
            ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], ["A3", "A3"], ["A4", "A4"], ["A5", "A5"], ["A6", "A6"], ["A7", "A7"], ["A8", "A8"], ["A9", "A9"], ["A10", "A10"], ["A11", "A11"], ["A12", "A12"], ["A13", "A13"], ["A14", "A14"], ["A15", "A15"]
        ],
        pwm: [ ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"], ["7", "7"], ["8", "8"], ["9", "9"], ["10", "10"], ["11", "11"], ["12", "12"], ["13", "13"], ["44", "44"], ["45", "45"], ["46", "46"] ],
        analog: [ ["A0", "A0"], ["A1", "A1"], ["A2", "A2"], ["A3", "A3"], ["A4", "A4"], ["A5", "A5"], ["A6", "A6"], ["A7", "A7"], ["A8", "A8"], ["A9", "A9"], ["A10", "A10"], ["A11", "A11"], ["A12", "A12"], ["A13", "A13"], ["A14", "A14"], ["A15", "A15"] ]
    }
};
boardPins.nano_old = boardPins.nano;

// Pin dropdown generators. Blocks keep a reference to these functions, so the
// options follow the selected board.
window.getDigitalPinOptions = function() { return (boardPins[selectedBoard] || boardPins.uno).digital; };
window.getAnalogPinOptions = function() { return (boardPins[selectedBoard] || boardPins.uno).analog; };
window.getPWMPinOptions = function() { return (boardPins[selectedBoard] || boardPins.uno).pwm; };

// --- Block colours (also read by app_motors.js) ---
const LOGIC_HUE = 210;
const LOOPS_HUE = 120;
const MATH_HUE = 230;
const TEXTS_HUE = 160;
const LISTS_HUE = 260;
const COLOUR_HUE = 20;
const VARIABLES_HUE = 330;
const FUNCTIONS_HUE = 290;
const ARDUINO_IO_HUE = 260; // Violet
const ARDUINO_TIME_HUE = 140; // Lime Green
const ARDUINO_GENERAL_HUE = 180; // Teal/Cyan
const ARDUINO_SERIAL_HUE = 170; // Teal/Blue
const SENSORS_HUE = 40; // New color for Sensors (Orange/Yellow)
const MOTORS_HUE = "#FF6680"; // Custom Color for Motors

// Default pins for blocks that have pin dropdowns. Without these a dropdown
// starts on its first option, pin 0, which is the USB serial RX line on
// Uno/Nano: the sketch compiles but Serial output is garbled and uploads can fail.
// Pins 2 and 3 are the interrupt pins the Encoder library needs.
const DEFAULT_PINS = {
    servo_attach: { PIN: '9' },
    l298n_attach: { ENA: '5', IN1: '4', IN2: '7', ENB: '6', IN3: '8', IN4: '12' },
    stepper_setup_2pin: { PIN1: '3', PIN2: '4' },
    stepper_setup_4pin: { PIN1: '8', PIN2: '9', PIN3: '10', PIN4: '11' },
    encoder_init: { CLK_PIN: '2', DT_PIN: '3' },
    sensor_ultrasonic_init: { TRIG_PIN: '10', ECHO_PIN: '11' }
};

function applyDefaultPins() {
    for (const [type, fields] of Object.entries(DEFAULT_PINS)) {
        const def = Blockly.Blocks[type];
        if (!def || def.__exoDefaultPins) continue;
        const originalInit = def.init;
        def.init = function() {
            originalInit.call(this);
            for (const [name, value] of Object.entries(fields)) {
                const field = this.getField(name);
                if (field && field.getOptions(false).some(o => o[1] === value)) field.setValue(value);
            }
        };
        def.__exoDefaultPins = true;
    }
}

function isPinField(field) {
    return field instanceof Blockly.FieldDropdown &&
        [window.getDigitalPinOptions, window.getAnalogPinOptions, window.getPWMPinOptions].includes(field.menuGenerator_);
}

// ---------------------------------------------------------------------------
// Small UI helpers
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);

function showStatus(message, type = 'info') {
    const el = $('statusMessages');
    if (!el) return;
    el.textContent = message;
    el.title = message;
    el.className = `status-messages status-${type}`;
}

/**
 * Modal dialog. Resolves with the entered text (prompt), true (confirm/alert)
 * or null when cancelled.
 */
function showDialog({ message, input = null, okText = 'OK', cancelText = 'Cancel', danger = false }) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.id = 'customPromptOverlay';
        const dialog = document.createElement('div');
        dialog.className = 'modal';
        dialog.id = 'customPromptDialog';
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');

        const text = document.createElement('p');
        text.textContent = message;
        dialog.appendChild(text);

        let field = null;
        if (input !== null) {
            field = document.createElement('input');
            field.type = 'text';
            field.value = input;
            dialog.appendChild(field);
        }

        const buttons = document.createElement('div');
        buttons.className = 'modal-buttons';
        if (cancelText) {
            const cancel = document.createElement('button');
            cancel.className = 'btn';
            cancel.textContent = cancelText;
            cancel.onclick = () => close(null);
            buttons.appendChild(cancel);
        }
        const ok = document.createElement('button');
        ok.className = danger ? 'btn btn-primary btn-danger' : 'btn btn-primary';
        ok.textContent = okText;
        ok.onclick = () => close(field ? field.value : true);
        buttons.appendChild(ok);
        dialog.appendChild(buttons);
        overlay.appendChild(dialog);

        const onKey = (e) => {
            if (e.key === 'Escape') { e.preventDefault(); close(null); }
            else if (e.key === 'Enter') { e.preventDefault(); close(field ? field.value : true); }
        };
        function close(value) {
            document.removeEventListener('keydown', onKey, true);
            overlay.remove();
            resolve(value);
        }
        overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(null); });
        document.addEventListener('keydown', onKey, true);
        document.body.appendChild(overlay);
        (field || ok).focus();
        if (field) field.select();
    });
}

function downloadFile(filename, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFilename(name, fallback, extension) {
    let base = (name || '').trim().replace(/\.[a-z0-9]{1,4}$/i, '').replace(/[^a-zA-Z0-9_\-]/g, '_');
    if (!base) base = fallback;
    return base + extension;
}

// ---------------------------------------------------------------------------
// Block definitions
// ---------------------------------------------------------------------------
function defineAllBlocks() {

    // --- Blink Built-in LED Block ---
    Blockly.Blocks['inout_buildin_led_blink'] = { init: function() { this.appendDummyInput().appendField("Blink Built-in LED (Pin 13)"); this.appendValueInput("DELAY_TIME").setCheck("Number").appendField("Delay (ms)"); this.setInputsInline(true); this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(ARDUINO_IO_HUE); this.setTooltip("Blinks the LED on Pin 13 with the specified delay."); this.setHelpUrl(""); } };

    // --- Standard Arduino Structure Blocks ---
     Blockly.Blocks['arduino_setup'] = {
       init: function() {
         this.appendDummyInput()
             .appendField("Arduino Setup");
         this.appendDummyInput()
             .appendField("Serial Rate")
             .appendField(new Blockly.FieldDropdown([
                 ["9600", "9600"],
                 ["115200", "115200"],
                 ["57600", "57600"],
                 ["38400", "38400"],
                 ["19200", "19200"],
                 ["4800", "4800"],
                 ["2400", "2400"],
                 ["1200", "1200"],
                 ["300", "300"]
             ]), "BAUD_RATE");
         this.appendStatementInput("SETUP");
         this.setColour(ARDUINO_GENERAL_HUE);
         this.setTooltip("Code in here runs once at the start.");
         this.setHelpUrl("");
       }
     };
    Blockly.Blocks['arduino_loop'] = { init: function() { this.appendStatementInput("LOOP").appendField("Arduino Loop Forever"); this.setColour(ARDUINO_GENERAL_HUE); this.setTooltip("Code in here repeats forever."); this.setHelpUrl(""); } };

    // --- Standard Arduino IO Block Definitions (Using Fields) ---
    Blockly.Blocks['io_digitalread'] = { init: function() { this.appendDummyInput().appendField("Digital Read Pin#").appendField(new Blockly.FieldDropdown(getDigitalPinOptions), "PIN"); this.setInputsInline(true); this.setOutput(true, "Boolean"); this.setColour(ARDUINO_IO_HUE); this.setTooltip("Read HIGH or LOW from a digital pin."); this.setHelpUrl(""); } };
    // io_pwm_write is defined in app_io.js (value input PIN, which is what the
    // generator in libs/generator/arduino_io.js reads). A dropdown version here
    // used to override it, so the selected pin was ignored and pin 3 was always used.
    Blockly.Blocks['io_analogread'] = { init: function() { this.appendDummyInput().appendField("Analog Read Pin#").appendField(new Blockly.FieldDropdown(getAnalogPinOptions), "PIN"); this.setInputsInline(true); this.setOutput(true, "Number"); this.setColour(ARDUINO_IO_HUE); this.setTooltip("Read an analog value (0-1023) from an analog pin."); this.setHelpUrl(""); } };
    Blockly.Blocks['io_highlow'] = { init: function() { this.appendDummyInput().appendField(new Blockly.FieldDropdown([["HIGH","HIGH"], ["LOW","LOW"]]), "STATE"); this.setOutput(true, "Boolean"); this.setColour(ARDUINO_IO_HUE); this.setTooltip("Represents HIGH (1) or LOW (0) state."); this.setHelpUrl(""); } };

    // --- Standard Arduino Time Block Definitions ---
    // Remove the duplicate time_delay block definition since it's now in arduino_time.js
    Blockly.Blocks['time_delaymicros'] = { init: function() { this.appendValueInput("DELAY_TIME_MICRO").setCheck("Number").appendField("Delay Microseconds"); this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(ARDUINO_TIME_HUE); this.setTooltip("Wait for a specified time in microseconds."); this.setHelpUrl(""); } };
    Blockly.Blocks['time_millis'] = { init: function() { this.appendDummyInput().appendField("Milliseconds since start"); this.setOutput(true, "Number"); this.setColour(ARDUINO_TIME_HUE); this.setTooltip("Number of milliseconds since the program started."); this.setHelpUrl(""); } };
    Blockly.Blocks['time_micros'] = { init: function() { this.appendDummyInput().appendField("Microseconds since start"); this.setOutput(true, "Number"); this.setColour(ARDUINO_TIME_HUE); this.setTooltip("Number of microseconds since the program started."); this.setHelpUrl(""); } };

    // --- Standard Arduino Serial Block Definitions ---
    Blockly.Blocks['serial_setup'] = { init: function() { this.appendDummyInput().appendField("Serial Begin Rate").appendField(new Blockly.FieldDropdown([["9600","9600"], ["300","300"], ["1200","1200"], ["2400","2400"], ["4800","4800"], ["14400","14400"], ["19200","19200"], ["28800","28800"], ["38400","38400"], ["57600","57600"], ["115200","115200"]]), "BAUD"); this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(ARDUINO_SERIAL_HUE); this.setTooltip("Initialize serial communication."); this.setHelpUrl(""); } };
    Blockly.Blocks['serial_print'] = { init: function() { this.appendValueInput("CONTENT").appendField("Serial Print"); this.appendDummyInput().appendField("Newline?").appendField(new Blockly.FieldCheckbox("TRUE"), "NEW_LINE"); this.setPreviousStatement(true, null); this.setNextStatement(true, null); this.setColour(ARDUINO_SERIAL_HUE); this.setTooltip("Prints data to the serial monitor, optionally adding a new line."); this.setHelpUrl(""); } };
    Blockly.Blocks['serial_available'] = { init: function() { this.appendDummyInput().appendField("Serial Available Bytes"); this.setOutput(true, "Number"); this.setColour(ARDUINO_SERIAL_HUE); this.setTooltip("Number of bytes available for reading from serial port."); this.setHelpUrl(""); } };
    Blockly.Blocks['serial_read'] = { init: function() { this.appendDummyInput().appendField("Serial Read Byte"); this.setOutput(true, "Number"); this.setColour(ARDUINO_SERIAL_HUE); this.setTooltip("Reads incoming serial data (one byte)."); this.setHelpUrl(""); } };

} // end defineAllBlocks

// ---------------------------------------------------------------------------
// Initialization
// ---------------------------------------------------------------------------
function initialize() {
    document.body.classList.toggle('web-mode', !isDesktop);
    $('modeInfo').textContent = isDesktop
        ? `Desktop app v${APP_VERSION}`
        : `Browser version v${APP_VERSION}: export the code or use the desktop app to upload`;

    if (typeof Blockly === 'undefined' || !Blockly.Arduino) {
        showStatus('Could not load the block editor. Reload the page.', 'error');
        return;
    }

    defineAllBlocks();
    if (typeof defineSensorBlocks === 'function') defineSensorBlocks();
    if (typeof defineMotorBlocks === 'function') defineMotorBlocks();
    applyDefaultPins();

    const savedBoard = localStorage.getItem('exoblocks.board');
    if (savedBoard && BOARDS[savedBoard]) $('boardSelector').value = savedBoard;
    selectedBoard = $('boardSelector').value;

    try {
        workspace = Blockly.inject($('blocklyDiv'), {
            toolbox: $('toolbox'),
            // Served locally so the desktop app works offline.
            media: 'libs/blockly/media/',
            renderer: 'zelos',
            theme: Blockly.Themes.Classic,
            grid: { spacing: 20, length: 3, colour: '#e6e2dc', snap: true },
            zoom: { controls: true, wheel: true, startScale: 0.9, maxScale: 3, minScale: 0.3, scaleSpeed: 1.2 },
            maxInstances: { arduino_setup: 1, arduino_loop: 1 },
            trashcan: true,
            move: { scrollbars: true, drag: true, wheel: true }
        });
    } catch (e) {
        console.error('Blockly inject failed:', e);
        showStatus(`Could not start the block editor: ${e.message}`, 'error');
        return;
    }

    Blockly.dialog.setPrompt((message, defaultValue, callback) => {
        showDialog({ message, input: defaultValue || '' }).then(callback);
    });
    Blockly.dialog.setConfirm((message, callback) => {
        showDialog({ message, okText: 'Yes', cancelText: 'No' }).then(v => callback(v === true));
    });
    Blockly.dialog.setAlert((message, callback) => {
        showDialog({ message, cancelText: null }).then(() => callback && callback());
    });

    if (!restoreWorkspace()) createDefaultBlocks();

    workspace.addChangeListener(onWorkspaceChanged);
    new ResizeObserver(() => Blockly.svgResize(workspace)).observe($('blocklyArea'));

    $('boardSelector').addEventListener('change', handleBoardChange);
    $('refreshPortsButton').addEventListener('click', populatePortSelector);
    $('uploadButton').addEventListener('click', handleUpload);
    $('newButton').addEventListener('click', handleNewProject);
    $('openButton').addEventListener('click', handleOpenWorkspaceFromFile);
    $('saveButton').addEventListener('click', handleSaveWorkspaceToFile);
    $('undoButton').addEventListener('click', () => workspace.undo(false));
    $('redoButton').addEventListener('click', () => workspace.undo(true));
    $('cleanupButton').addEventListener('click', cleanupWorkspace);
    $('copyButton').addEventListener('click', copyCode);
    $('exportButton').addEventListener('click', handleExport);
    document.addEventListener('keydown', onShortcut);

    setupExamples();
    setupBlockSearch();
    setupTabs();
    setupSplitter();
    SerialMonitor.init();

    generateCodeAndUpdatePreview();
    updateUndoButtons();
    if (isDesktop) populatePortSelector();
    showStatus('Ready');
}

function onShortcut(e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 's') { e.preventDefault(); handleSaveWorkspaceToFile(); }
    else if (key === 'u' && isDesktop) { e.preventDefault(); handleUpload(); }
}

// ---------------------------------------------------------------------------
// Workspace and code
// ---------------------------------------------------------------------------
let saveTimer = null;

function onWorkspaceChanged(event) {
    updateUndoButtons();
    if (event.isUiEvent) return;
    generateCodeAndUpdatePreview();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveWorkspace, 300);
}

function updateUndoButtons() {
    if (!workspace) return;
    $('undoButton').disabled = workspace.getUndoStack().length === 0;
    $('redoButton').disabled = workspace.getRedoStack().length === 0;
}

function generateCodeAndUpdatePreview() {
    if (!workspace) return;
    const view = $('codeDiv');
    try {
        currentCode = Blockly.Arduino.workspaceToCode(workspace);
        view.textContent = currentCode;
        if (window.Prism && Prism.languages.cpp) Prism.highlightElement(view);
    } catch (e) {
        console.error('Code generation failed:', e);
        currentCode = '';
        view.textContent = `/* Could not generate code: ${e.message} */`;
        showStatus(`Could not generate code: ${e.message}`, 'error');
    }
}

function createDefaultBlocks() {
    Blockly.Events.disable();
    try {
        workspace.clear();
        const xml = `<xml xmlns="https://developers.google.com/blockly/xml">
            <block type="arduino_setup" x="40" y="40"><field name="BAUD_RATE">9600</field></block>
            <block type="arduino_loop" x="40" y="200"><statement name="LOOP">
                <block type="time_delay"><value name="DELAY_TIME_MILI"><shadow type="math_number"><field name="NUM">1000</field></shadow></value></block>
            </statement></block></xml>`;
        Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(xml), workspace);
    } finally {
        Blockly.Events.enable();
    }
    workspace.clearUndo();
    generateCodeAndUpdatePreview();
}

function restoreWorkspace() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return false;
    try {
        const data = JSON.parse(saved);
        Blockly.serialization.workspaces.load(data, workspace);
        workspace.clearUndo();
        return true;
    } catch (e) {
        console.error('Could not restore the saved workspace:', e);
        showStatus('Your last program could not be restored, starting a new one.', 'warning');
        return false;
    }
}

function saveWorkspace() {
    if (!workspace) return;
    try {
        const state = Blockly.serialization.workspaces.save(workspace);
        state.version = WORKSPACE_VERSION;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
        console.error('Could not save the workspace:', e);
        showStatus(`Could not save your program in this browser: ${e.message}`, 'error');
    }
}

// True when the workspace holds more than the starting setup/loop/delay.
function hasUserBlocks() {
    return workspace.getAllBlocks(false).some(b => !['arduino_setup', 'arduino_loop', 'time_delay', 'math_number'].includes(b.type));
}

async function handleNewProject() {
    if (hasUserBlocks()) {
        const ok = await showDialog({ message: 'Start a new program? The blocks on the workspace will be removed. Save first if you want to keep them.', okText: 'Start new' });
        if (!ok) return;
    }
    createDefaultBlocks();
    saveWorkspace();
    showStatus('New program');
}

function cleanupWorkspace() {
    workspace.cleanUp();
    showStatus('Blocks tidied up');
}

function handleBoardChange(event) {
    selectedBoard = event.target.value;
    localStorage.setItem('exoblocks.board', selectedBoard);
    Blockly.Events.setGroup(true);
    for (const block of workspace.getAllBlocks(false)) {
        const defaults = DEFAULT_PINS[block.type] || {};
        for (const input of block.inputList) {
            for (const field of input.fieldRow) {
                if (!isPinField(field)) continue;
                const options = field.getOptions(false);
                if (options.some(o => o[1] === field.getValue())) {
                    field.forceRerender();
                    continue;
                }
                const preferred = defaults[field.name];
                const fallback = options.find(o => o[1] === preferred) || options.find(o => o[1] !== '0' && o[1] !== '1') || options[0];
                field.setValue(fallback[1]);
            }
        }
    }
    Blockly.Events.setGroup(false);
    generateCodeAndUpdatePreview();
    showStatus(`Board set to ${BOARDS[selectedBoard].name}`);
}

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------
function handleOpenWorkspaceFromFile() {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json,application/json';
    picker.onchange = () => {
        const file = picker.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const data = JSON.parse(reader.result);
                if (!data || typeof data !== 'object' || (!data.blocks && !data.variables)) {
                    throw new Error('this is not an ExoBlocks project file');
                }
                workspace.clear();
                Blockly.serialization.workspaces.load(data, workspace);
                saveWorkspace();
                showStatus(`Opened ${file.name}`, 'success');
            } catch (e) {
                showStatus(`Could not open ${file.name}: ${e.message}`, 'error');
            }
        };
        reader.readAsText(file);
    };
    picker.click();
}

async function handleSaveWorkspaceToFile() {
    const name = await showDialog({ message: 'Save the project as:', input: 'my_project.json', okText: 'Save' });
    if (name === null) return;
    const filename = safeFilename(name, 'my_project', '.json');
    const state = Blockly.serialization.workspaces.save(workspace);
    state.version = WORKSPACE_VERSION;
    downloadFile(filename, JSON.stringify(state, null, 2), 'application/json');
    showStatus(`Saved ${filename}`, 'success');
}

async function handleExport() {
    const name = await showDialog({ message: 'Export the Arduino code as:', input: 'my_sketch', okText: 'Export' });
    if (name === null) return;
    const filename = safeFilename(name, 'my_sketch', '.ino');
    downloadFile(filename, Blockly.Arduino.workspaceToCode(workspace), 'text/plain');
    showStatus(`Exported ${filename}. Open it in the Arduino IDE to upload.`, 'success');
}

async function copyCode() {
    try {
        await navigator.clipboard.writeText(currentCode);
        showStatus('Code copied', 'success');
    } catch (e) {
        const range = document.createRange();
        range.selectNodeContents($('codeDiv'));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        showStatus('Press Ctrl+C to copy the selected code');
    }
}

// ---------------------------------------------------------------------------
// Examples
// ---------------------------------------------------------------------------
function setupExamples() {
    const select = $('exampleSelector');
    for (const example of window.EXOBLOCKS_EXAMPLES || []) {
        const option = document.createElement('option');
        option.value = example.id;
        option.textContent = example.title;
        option.title = example.description;
        select.appendChild(option);
    }
    select.addEventListener('change', async () => {
        const example = (window.EXOBLOCKS_EXAMPLES || []).find(e => e.id === select.value);
        select.value = '';
        if (example) await loadExample(example);
    });
}

async function loadExample(example) {
    if (hasUserBlocks()) {
        const ok = await showDialog({ message: `Open the "${example.title}" example? The blocks on the workspace will be replaced.`, okText: 'Open example' });
        if (!ok) return;
    }
    workspace.clear();
    Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(example.xml), workspace);
    workspace.scrollCenter();
    saveWorkspace();
    showStatus(`${example.title}: ${example.description}`);
}

// ---------------------------------------------------------------------------
// Block search: shows matching toolbox blocks in the flyout
// ---------------------------------------------------------------------------
let blockIndex = null;

function buildBlockIndex() {
    const scratch = new Blockly.Workspace();
    const index = [];
    for (const category of $('toolbox').querySelectorAll('category')) {
        const categoryName = category.getAttribute('name') || '';
        for (const el of category.children) {
            if (el.tagName.toLowerCase() !== 'block') continue;
            let label = el.getAttribute('type');
            try {
                label = Blockly.Xml.domToBlock(el.cloneNode(true), scratch).toString();
            } catch (e) { /* keep the type name */ }
            index.push({ el, categoryName, haystack: `${label} ${el.getAttribute('type').replace(/_/g, ' ')} ${categoryName}`.toLowerCase() });
        }
    }
    scratch.dispose();
    return index;
}

function setupBlockSearch() {
    const input = $('blockSearch');
    let timer = null;
    input.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => showSearchResults(input.value), 120);
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            input.value = '';
            workspace.getToolbox().getFlyout().hide();
        }
    });
    input.addEventListener('focus', () => { if (input.value) showSearchResults(input.value); });
}

function showSearchResults(query) {
    const toolbox = workspace.getToolbox();
    const flyout = toolbox.getFlyout();
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) { flyout.hide(); return; }
    if (!blockIndex) blockIndex = buildBlockIndex();
    const matches = blockIndex.filter(item => words.every(w => item.haystack.includes(w)));
    toolbox.clearSelection();
    const contents = matches.length
        ? matches.slice(0, 40).map(item => ({ kind: 'block', blockxml: item.el.cloneNode(true) }))
        : [{ kind: 'label', text: `No blocks match "${query}"` }];
    flyout.show(contents);
    flyout.scrollToStart();
}

// ---------------------------------------------------------------------------
// Side panel: tabs and resizable splitter
// ---------------------------------------------------------------------------
function setupTabs() {
    const tabs = [['codeTab', 'codePanel'], ['serialTab', 'serialPanel']];
    for (const [tabId, panelId] of tabs) {
        $(tabId).addEventListener('click', () => {
            for (const [otherTab, otherPanel] of tabs) {
                const active = otherTab === tabId;
                $(otherTab).classList.toggle('active', active);
                $(otherTab).setAttribute('aria-selected', String(active));
                $(otherPanel).hidden = !active;
            }
        });
    }
}

function setupSplitter() {
    const splitter = $('splitter');
    const workbench = document.querySelector('.workbench');
    const setWidth = (px) => {
        const total = workbench.clientWidth;
        const clamped = Math.max(260, Math.min(total * 0.75, px));
        document.documentElement.style.setProperty('--side-width', `${clamped}px`);
        return clamped;
    };
    const saved = Number(localStorage.getItem(SIDE_WIDTH_KEY));
    if (saved) setWidth(saved);

    splitter.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        splitter.setPointerCapture(e.pointerId);
        splitter.classList.add('dragging');
        const right = workbench.getBoundingClientRect().right;
        const move = (ev) => setWidth(right - ev.clientX);
        const up = (ev) => {
            splitter.removeEventListener('pointermove', move);
            splitter.removeEventListener('pointerup', up);
            splitter.classList.remove('dragging');
            localStorage.setItem(SIDE_WIDTH_KEY, String(Math.round(setWidth(right - ev.clientX))));
        };
        splitter.addEventListener('pointermove', move);
        splitter.addEventListener('pointerup', up);
    });
    splitter.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const panel = document.querySelector('.side-panel');
        const width = setWidth(panel.getBoundingClientRect().width + (e.key === 'ArrowLeft' ? 40 : -40));
        localStorage.setItem(SIDE_WIDTH_KEY, String(Math.round(width)));
    });
}

// ---------------------------------------------------------------------------
// Ports and upload (desktop app)
// ---------------------------------------------------------------------------
const ARDUINO_USB_VENDORS = ['2341', '2a03', '1a86', '0403', '10c4', '067b'];

async function populatePortSelector() {
    if (!isDesktop) return;
    const select = $('portSelector');
    const refresh = $('refreshPortsButton');
    const previous = select.value;
    refresh.disabled = true;
    refresh.innerHTML = '<i class="fas fa-sync-alt fa-spin"></i>';
    try {
        const ports = await bridge.invoke('list-ports');
        // Boards (Arduino, CH340, FTDI, CP210x, Prolific) first, other ports after.
        const isBoard = (p) => ARDUINO_USB_VENDORS.includes(String(p.vendorId || '').toLowerCase());
        ports.sort((a, b) => Number(isBoard(b)) - Number(isBoard(a)) || a.path.localeCompare(b.path, undefined, { numeric: true }));
        select.innerHTML = '';
        const placeholder = new Option(ports.length ? 'Select a port' : 'No ports found', '');
        select.appendChild(placeholder);
        for (const port of ports) {
            const label = port.manufacturer ? `${port.path} (${port.manufacturer})` : port.path;
            select.appendChild(new Option(label, port.path));
        }
        const boards = ports.filter(isBoard);
        if (ports.some(p => p.path === previous)) select.value = previous;
        else if (boards.length === 1) select.value = boards[0].path;
        showStatus(boards.length
            ? `Found ${boards.length} board${boards.length === 1 ? '' : 's'}`
            : 'No board found. Plug in the USB cable and scan again.', boards.length ? 'success' : 'warning');
    } catch (e) {
        showStatus(`Could not list ports: ${e.message}`, 'error');
    } finally {
        refresh.disabled = false;
        refresh.innerHTML = '<i class="fas fa-sync-alt"></i>';
        SerialMonitor.updateControls();
    }
}

let uploading = false;

async function handleUpload() {
    if (!isDesktop || uploading) return;
    const port = $('portSelector').value;
    if (!port) {
        showStatus('Select the port your board is connected to first', 'error');
        $('portSelector').focus();
        return;
    }
    const button = $('uploadButton');
    const board = BOARDS[selectedBoard];
    uploading = true;
    button.disabled = true;
    button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Uploading</span>';
    const reconnect = SerialMonitor.isConnectedTo(port);
    if (reconnect) await SerialMonitor.disconnect();
    showStatus(`Compiling and uploading to ${board.name} on ${port}. The first upload can take a minute.`);
    try {
        const code = Blockly.Arduino.workspaceToCode(workspace);
        const result = await bridge.invoke('upload-code', { code, port, board: board.fqbn });
        if (result && result.success) {
            showStatus(`Uploaded to ${board.name} on ${port}`, 'success');
        } else {
            showStatus(result ? result.message : 'Upload failed: no response', 'error');
            if (result && result.error) console.warn('Upload error details:', result.error);
        }
    } catch (e) {
        showStatus(`Upload failed: ${e.message}`, 'error');
    } finally {
        uploading = false;
        button.disabled = false;
        button.innerHTML = '<i class="fas fa-upload"></i> <span>Upload</span>';
        if (reconnect) setTimeout(() => SerialMonitor.connect(), 1500);
    }
}

// ---------------------------------------------------------------------------
// Serial Monitor: desktop app (IPC) or browser (Web Serial, Chrome/Edge)
// ---------------------------------------------------------------------------
const SerialMonitor = {
    MAX_CHARS: 200000,
    port: null,          // desktop: port path; browser: SerialPort object
    reader: null,
    connected: false,
    busy: false,

    init() {
        $('serialConnectButton').addEventListener('click', () => (this.connected ? this.disconnect() : this.connect()));
        $('serialClearButton').addEventListener('click', () => { $('serialOutput').textContent = ''; });
        $('serialSendForm').addEventListener('submit', (e) => { e.preventDefault(); this.send(); });
        $('portSelector').addEventListener('change', () => this.updateControls());
        if (isDesktop) {
            bridge.on('serial-data', ({ port, data }) => { if (port === this.port) this.append(data); });
            bridge.on('serial-closed', ({ port }) => { if (port === this.port) this.onClosed('Disconnected'); });
        }
        if (!isDesktop && !('serial' in navigator)) {
            $('serialHint').textContent = 'The Serial Monitor needs the desktop app, or Chrome or Edge on a computer.';
        } else if (!isDesktop) {
            $('serialHint').textContent = 'Close any other program using the board (such as the Arduino IDE) before connecting.';
        }
        this.updateControls();
    },

    available() { return isDesktop || ('serial' in navigator); },

    isConnectedTo(portPath) { return this.connected && isDesktop && this.port === portPath; },

    updateControls() {
        const button = $('serialConnectButton');
        const canConnect = this.available() && (!isDesktop || !!$('portSelector').value);
        button.disabled = this.busy || (!this.connected && !canConnect);
        button.innerHTML = this.connected
            ? '<i class="fas fa-plug-circle-xmark"></i> <span>Disconnect</span>'
            : '<i class="fas fa-plug"></i> <span>Connect</span>';
        button.classList.toggle('btn-primary', !this.connected);
        $('serialInput').disabled = !this.connected;
        $('serialSendButton').disabled = !this.connected;
        $('baudSelector').disabled = this.connected;
    },

    append(text) {
        const out = $('serialOutput');
        let content = out.textContent + text;
        if (content.length > this.MAX_CHARS) content = content.slice(-this.MAX_CHARS);
        out.textContent = content;
        if ($('autoscrollCheck').checked) out.scrollTop = out.scrollHeight;
    },

    async connect() {
        if (this.connected || this.busy) return;
        const baudRate = Number($('baudSelector').value);
        this.busy = true;
        this.updateControls();
        try {
            if (isDesktop) {
                const portPath = $('portSelector').value;
                if (!portPath) throw new Error('select a port first');
                await bridge.invoke('open-port', portPath, { baudRate });
                this.port = portPath;
                showStatus(`Serial Monitor connected to ${portPath} at ${baudRate} baud`, 'success');
            } else {
                const port = await navigator.serial.requestPort();
                await port.open({ baudRate });
                this.port = port;
                this.readLoop(port);
                showStatus(`Serial Monitor connected at ${baudRate} baud`, 'success');
            }
            this.connected = true;
        } catch (e) {
            if (e && e.name === 'NotFoundError') showStatus('No port selected');
            else showStatus(`Serial Monitor could not connect: ${e.message}`, 'error');
        } finally {
            this.busy = false;
            this.updateControls();
        }
    },

    async readLoop(port) {
        const decoder = new TextDecoder();
        while (port.readable && this.port === port) {
            this.reader = port.readable.getReader();
            try {
                for (;;) {
                    const { value, done } = await this.reader.read();
                    if (done) break;
                    this.append(decoder.decode(value, { stream: true }));
                }
            } catch (e) {
                if (this.port === port) this.onClosed(`Serial Monitor disconnected: ${e.message}`);
                break;
            } finally {
                this.reader.releaseLock();
                this.reader = null;
            }
        }
    },

    async disconnect() {
        if (!this.connected) return;
        const port = this.port;
        this.port = null;
        try {
            if (isDesktop) {
                await bridge.invoke('close-port', port);
            } else {
                if (this.reader) await this.reader.cancel();
                await port.close();
            }
        } catch (e) {
            console.warn('Closing the serial port failed:', e);
        }
        this.onClosed('Serial Monitor disconnected');
    },

    onClosed(message) {
        this.connected = false;
        this.port = null;
        this.updateControls();
        showStatus(message);
    },

    async send() {
        const input = $('serialInput');
        if (!this.connected || !input.value) return;
        const text = input.value + $('lineEnding').value.replace(/\\n/g, '\n').replace(/\\r/g, '\r');
        try {
            if (isDesktop) {
                await bridge.invoke('write-port', this.port, text);
            } else {
                const writer = this.port.writable.getWriter();
                await writer.write(new TextEncoder().encode(text));
                writer.releaseLock();
            }
            input.value = '';
        } catch (e) {
            showStatus(`Could not send: ${e.message}`, 'error');
        }
    }
};

document.addEventListener('DOMContentLoaded', initialize);
