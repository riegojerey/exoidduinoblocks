/**
 * ExoBlocks - blocks for the sensors in common Arduino starter kits.
 *
 * Every block here is self-contained: it takes the pin(s) it is wired to and
 * the code generator (libs/generator/sensors_kit.js) adds the pinMode(),
 * #include and setup code by itself, so a beginner only needs one block to
 * read a sensor. Pin dropdowns use the board-aware pin lists from app.js.
 */
'use strict';

(function () {
    if (typeof Blockly === 'undefined') {
        throw new Error('Blockly core not loaded before app_sensors_kit.js!');
    }

    const HUE = 40; // same colour as the other sensor blocks
    const digitalPinField = () => new Blockly.FieldDropdown(window.getDigitalPinOptions);
    const analogPinField = () => new Blockly.FieldDropdown(window.getAnalogPinOptions);

    function define(type, spec) {
        Blockly.Blocks[type] = {
            init: function () {
                spec.build.call(this);
                this.setInputsInline(true);
                this.setColour(HUE);
                if (spec.output !== undefined) this.setOutput(true, spec.output);
                this.setTooltip(spec.tooltip);
                this.setHelpUrl(spec.help || '');
            }
        };
    }

    // ---------- Buttons and switches ----------
    define('sensor_button', {
        output: 'Boolean',
        build() {
            this.appendDummyInput()
                .appendField('button on pin').appendField(digitalPinField(), 'PIN')
                .appendField('is').appendField(new Blockly.FieldDropdown([['pressed', 'PRESSED'], ['not pressed', 'RELEASED']]), 'STATE');
        },
        tooltip: 'True while a push button is pressed. Wire the button between the pin and GND (no resistor needed: the internal pull-up is used).',
        help: 'https://docs.arduino.cc/built-in-examples/digital/InputPullupSerial/'
    });

    define('sensor_touch', {
        output: 'Boolean',
        build() {
            this.appendDummyInput().appendField('touch sensor on pin').appendField(digitalPinField(), 'PIN').appendField('is touched');
        },
        tooltip: 'True while a TTP223 touch sensor is touched (its SIG pin reads HIGH).'
    });

    // ---------- Motion and obstacles ----------
    define('sensor_pir', {
        output: 'Boolean',
        build() {
            this.appendDummyInput().appendField('motion detected by PIR on pin').appendField(digitalPinField(), 'PIN');
        },
        tooltip: 'True while a PIR motion sensor (HC-SR501) sees movement. After power-up it needs about a minute to settle.'
    });

    define('sensor_ir_obstacle', {
        output: 'Boolean',
        build() {
            this.appendDummyInput().appendField('IR obstacle sensor on pin').appendField(digitalPinField(), 'PIN').appendField('sees an obstacle');
        },
        tooltip: 'True when an IR obstacle sensor (FC-51) sees something in front of it (its OUT pin goes LOW). Turn the small screw to change the range.'
    });

    define('sensor_line', {
        output: 'Boolean',
        build() {
            this.appendDummyInput()
                .appendField('line sensor on pin').appendField(digitalPinField(), 'PIN')
                .appendField('sees').appendField(new Blockly.FieldDropdown([['black', 'BLACK'], ['white', 'WHITE']]), 'COLOR');
        },
        tooltip: 'Line tracking sensor (TCRT5000 module). Its output is HIGH over a black line and LOW over a white surface. Turn the screw to adjust it for your track.'
    });

    define('sensor_flame', {
        output: 'Boolean',
        build() {
            this.appendDummyInput().appendField('flame detected on pin').appendField(digitalPinField(), 'PIN');
        },
        tooltip: 'True when a flame sensor module sees a flame (its DO pin goes LOW, the module LED lights). If it works the other way round, turn the screw or use a "not" block.'
    });

    // ---------- Analog sensors ----------
    define('sensor_sound', {
        output: 'Number',
        build() {
            this.appendDummyInput().appendField('sound level on pin').appendField(analogPinField(), 'PIN');
        },
        tooltip: 'Loudness from a sound sensor module (KY-038 / KY-037 AO pin), 0 to 1023. Louder sounds give bigger numbers.'
    });

    define('sensor_soil_moisture', {
        output: 'Number',
        build() {
            this.appendDummyInput()
                .appendField('soil moisture on pin').appendField(analogPinField(), 'PIN')
                .appendField('as').appendField(new Blockly.FieldDropdown([['percent (0-100)', 'PERCENT'], ['raw value (0-1023)', 'RAW']]), 'UNIT');
        },
        tooltip: 'Soil moisture sensor. 0% is dry air, 100% is in water. Dry soil reads high raw values, wet soil low ones.'
    });

    define('sensor_water_level', {
        output: 'Number',
        build() {
            this.appendDummyInput().appendField('water level on pin').appendField(analogPinField(), 'PIN');
        },
        tooltip: 'Water level (rain) sensor, 0 to 1023. More water on the sensor gives a bigger number.'
    });

    define('sensor_temperature_analog', {
        output: 'Number',
        build() {
            this.appendDummyInput()
                .appendField('temperature °C from').appendField(new Blockly.FieldDropdown([['LM35', 'LM35'], ['TMP36', 'TMP36']]), 'MODEL')
                .appendField('on pin').appendField(analogPinField(), 'PIN');
        },
        tooltip: 'Temperature in °C from an LM35 or TMP36 analog temperature sensor powered from 5V.'
    });

    // ---------- Temperature and humidity (libraries) ----------
    define('sensor_dht', {
        output: 'Number',
        build() {
            this.appendDummyInput()
                .appendField(new Blockly.FieldDropdown([['DHT11', 'DHT11'], ['DHT22', 'DHT22']]), 'MODEL')
                .appendField('on pin').appendField(digitalPinField(), 'PIN')
                .appendField(new Blockly.FieldDropdown([['temperature °C', 'TEMP_C'], ['temperature °F', 'TEMP_F'], ['humidity %', 'HUMIDITY']]), 'VALUE');
        },
        tooltip: 'Temperature or humidity from a DHT11 or DHT22 sensor. It can be read about once per second (DHT11) or every two seconds (DHT22). Uses the Adafruit DHT library.',
        help: 'https://learn.adafruit.com/dht'
    });

    define('sensor_ds18b20', {
        output: 'Number',
        build() {
            this.appendDummyInput().appendField('DS18B20 temperature °C on pin').appendField(digitalPinField(), 'PIN');
        },
        tooltip: 'Temperature from a DS18B20 (often the waterproof probe). Needs a 4.7 kΩ resistor between the data pin and 5V (modules usually have it). Returns -127 if no sensor is found.'
    });

    // ---------- Joystick ----------
    define('sensor_joystick_direction', {
        output: 'Boolean',
        build() {
            this.appendDummyInput()
                .appendField('joystick X').appendField(analogPinField(), 'X_PIN')
                .appendField('Y').appendField(analogPinField(), 'Y_PIN')
                .appendField('pushed').appendField(new Blockly.FieldDropdown([['up', 'UP'], ['down', 'DOWN'], ['left', 'LEFT'], ['right', 'RIGHT'], ['to the middle', 'CENTER']]), 'DIRECTION');
        },
        tooltip: 'True when a joystick module (VRx/VRy pins) is pushed in that direction. If up and down are swapped, turn the module around or swap the choices.'
    });

    define('sensor_joystick_position', {
        output: 'Number',
        build() {
            this.appendDummyInput()
                .appendField('joystick position on pin').appendField(analogPinField(), 'PIN')
                .appendField('(-100 to 100)');
        },
        tooltip: 'How far a joystick axis is pushed: -100 one way, 0 in the middle, 100 the other way. Use the VRx pin for left/right and VRy for up/down.'
    });

    // ---------- IR remote ----------
    define('sensor_ir_remote_received', {
        output: 'Boolean',
        build() {
            this.appendDummyInput().appendField('IR remote button pressed (receiver on pin').appendField(digitalPinField(), 'PIN').appendField(')');
        },
        tooltip: 'True once each time the IR receiver (VS1838B / KY-022) gets a button from a remote. Then use "IR remote button code" to see which one. Uses the IRremote library.',
        help: 'https://github.com/Arduino-IRremote/Arduino-IRremote'
    });

    define('sensor_ir_remote_code', {
        output: 'Number',
        build() {
            this.appendDummyInput().appendField('IR remote button code');
        },
        tooltip: 'The code of the last remote button received. Print it to the Serial Monitor to find the code of each button.'
    });

    window.SENSORS_KIT_TYPES = ['sensor_button', 'sensor_touch', 'sensor_pir', 'sensor_ir_obstacle', 'sensor_line', 'sensor_flame',
        'sensor_sound', 'sensor_soil_moisture', 'sensor_water_level', 'sensor_temperature_analog', 'sensor_dht', 'sensor_ds18b20',
        'sensor_joystick_direction', 'sensor_joystick_position', 'sensor_ir_remote_received', 'sensor_ir_remote_code'];
})();
