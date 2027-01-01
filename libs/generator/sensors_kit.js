/**
 * Arduino code generators for the starter-kit sensor blocks (app_sensors_kit.js).
 *
 * Each block adds its own pinMode()/#include/object/setup code, keyed by pin,
 * so the same sensor used in several places is only set up once.
 */
'use strict';

if (typeof Blockly === 'undefined' || !Blockly.Arduino) {
    throw new Error('Blockly or Blockly.Arduino is not loaded!');
}

(function () {
    const A = Blockly.Arduino;
    const id = (pin) => String(pin).replace(/[^A-Za-z0-9_]/g, '_');

    function inputPin(pin, mode) {
        A.setups_['pinmode_' + id(pin)] = `pinMode(${pin}, ${mode});`;
    }

    // --- Buttons and switches ---
    A.forBlock['sensor_button'] = function (block) {
        const pin = block.getFieldValue('PIN');
        inputPin(pin, 'INPUT_PULLUP');
        // With INPUT_PULLUP the pin reads LOW while the button connects it to GND.
        const level = block.getFieldValue('STATE') === 'PRESSED' ? 'LOW' : 'HIGH';
        return [`(digitalRead(${pin}) == ${level})`, A.ORDER_ATOMIC];
    };

    A.forBlock['sensor_touch'] = function (block) {
        const pin = block.getFieldValue('PIN');
        inputPin(pin, 'INPUT');
        return [`(digitalRead(${pin}) == HIGH)`, A.ORDER_ATOMIC];
    };

    // --- Motion and obstacles ---
    A.forBlock['sensor_pir'] = function (block) {
        const pin = block.getFieldValue('PIN');
        inputPin(pin, 'INPUT');
        return [`(digitalRead(${pin}) == HIGH)`, A.ORDER_ATOMIC];
    };

    A.forBlock['sensor_ir_obstacle'] = function (block) {
        const pin = block.getFieldValue('PIN');
        inputPin(pin, 'INPUT');
        return [`(digitalRead(${pin}) == LOW)`, A.ORDER_ATOMIC];
    };

    A.forBlock['sensor_line'] = function (block) {
        const pin = block.getFieldValue('PIN');
        inputPin(pin, 'INPUT');
        const level = block.getFieldValue('COLOR') === 'BLACK' ? 'HIGH' : 'LOW';
        return [`(digitalRead(${pin}) == ${level})`, A.ORDER_ATOMIC];
    };

    A.forBlock['sensor_flame'] = function (block) {
        const pin = block.getFieldValue('PIN');
        inputPin(pin, 'INPUT');
        return [`(digitalRead(${pin}) == LOW)`, A.ORDER_ATOMIC];
    };

    // --- Analog sensors ---
    A.forBlock['sensor_sound'] = function (block) {
        return [`analogRead(${block.getFieldValue('PIN')})`, A.ORDER_ATOMIC];
    };

    A.forBlock['sensor_soil_moisture'] = function (block) {
        const pin = block.getFieldValue('PIN');
        if (block.getFieldValue('UNIT') === 'RAW') return [`analogRead(${pin})`, A.ORDER_ATOMIC];
        // Dry reads about 1023, in water about 0.
        return [`constrain(map(analogRead(${pin}), 1023, 0, 0, 100), 0, 100)`, A.ORDER_ATOMIC];
    };

    A.forBlock['sensor_water_level'] = function (block) {
        return [`analogRead(${block.getFieldValue('PIN')})`, A.ORDER_ATOMIC];
    };

    A.forBlock['sensor_temperature_analog'] = function (block) {
        const pin = block.getFieldValue('PIN');
        // LM35: 10 mV per °C. TMP36: 10 mV per °C with a 500 mV offset. 5 V reference.
        const millivolts = `(analogRead(${pin}) * 5000.0 / 1023.0)`;
        const code = block.getFieldValue('MODEL') === 'TMP36'
            ? `((${millivolts} - 500.0) / 10.0)`
            : `(${millivolts} / 10.0)`;
        return [code, A.ORDER_ATOMIC];
    };

    // --- DHT11 / DHT22 (Adafruit "DHT sensor library") ---
    A.forBlock['sensor_dht'] = function (block) {
        const pin = block.getFieldValue('PIN');
        const model = block.getFieldValue('MODEL');
        const name = `${model.toLowerCase()}_${id(pin)}`;
        A.includes_['include_dht'] = '#include <DHT.h>';
        A.definitions_['dht_' + name] = `DHT ${name}(${pin}, ${model});`;
        A.setups_['dht_' + name] = `${name}.begin();`;
        const value = block.getFieldValue('VALUE');
        const code = value === 'HUMIDITY' ? `${name}.readHumidity()`
            : value === 'TEMP_F' ? `${name}.readTemperature(true)`
            : `${name}.readTemperature()`;
        return [code, A.ORDER_ATOMIC];
    };

    // --- DS18B20 (OneWire + DallasTemperature) ---
    A.forBlock['sensor_ds18b20'] = function (block) {
        const pin = block.getFieldValue('PIN');
        const name = `ds18b20_${id(pin)}`;
        A.includes_['include_onewire'] = '#include <OneWire.h>';
        A.includes_['include_dallas'] = '#include <DallasTemperature.h>';
        A.definitions_['ds18b20_' + name] =
            `OneWire ${name}_wire(${pin});\n` +
            `DallasTemperature ${name}(&${name}_wire);\n\n` +
            `float read_${name}() {\n` +
            `  ${name}.requestTemperatures();\n` +
            `  return ${name}.getTempCByIndex(0);\n` +
            `}`;
        A.setups_['ds18b20_' + name] = `${name}.begin();`;
        return [`read_${name}()`, A.ORDER_ATOMIC];
    };

    // --- Joystick ---
    A.forBlock['sensor_joystick_direction'] = function (block) {
        const x = `analogRead(${block.getFieldValue('X_PIN')})`;
        const y = `analogRead(${block.getFieldValue('Y_PIN')})`;
        const codes = {
            UP: `(${y} < 300)`,
            DOWN: `(${y} > 700)`,
            LEFT: `(${x} < 300)`,
            RIGHT: `(${x} > 700)`,
            CENTER: `(abs(${x} - 512) < 150 && abs(${y} - 512) < 150)`
        };
        return [codes[block.getFieldValue('DIRECTION')], A.ORDER_ATOMIC];
    };

    A.forBlock['sensor_joystick_position'] = function (block) {
        return [`map(analogRead(${block.getFieldValue('PIN')}), 0, 1023, -100, 100)`, A.ORDER_ATOMIC];
    };

    // --- IR remote (IRremote 4.x) ---
    A.forBlock['sensor_ir_remote_received'] = function (block) {
        const pin = block.getFieldValue('PIN');
        A.includes_['include_irremote'] = '#include <IRremote.hpp>';
        A.definitions_['ir_remote_code'] = 'unsigned long irLastCode = 0; // last button code from the IR remote';
        A.definitions_['ir_remote'] =
            '// True once for each button press received from the remote.\n' +
            'bool irReceived() {\n' +
            '  if (!IrReceiver.decode()) return false;\n' +
            '  bool isRepeat = IrReceiver.decodedIRData.flags & IRDATA_FLAGS_IS_REPEAT;\n' +
            '  if (!isRepeat) irLastCode = IrReceiver.decodedIRData.command;\n' +
            '  IrReceiver.resume();\n' +
            '  return !isRepeat;\n' +
            '}';
        A.setups_['ir_remote'] = `IrReceiver.begin(${pin}, DISABLE_LED_FEEDBACK);`;
        return ['irReceived()', A.ORDER_ATOMIC];
    };

    A.forBlock['sensor_ir_remote_code'] = function (block) {
        // Same key as in the "received" block, so the variable is declared once
        // whichever block is generated first.
        A.definitions_['ir_remote_code'] = 'unsigned long irLastCode = 0; // last button code from the IR remote';
        return ['irLastCode', A.ORDER_ATOMIC];
    };
})();
