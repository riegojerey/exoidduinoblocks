/**
 * ExoBlocks example projects, shown in the Examples menu.
 * Each example is Blockly XML. Pins follow the defaults of the blocks
 * (servo 9, L298N ENA 5 / IN1 4 / IN2 7 / ENB 6 / IN3 8 / IN4 12,
 * ultrasonic trig 10 / echo 11).
 */
'use strict';

(function () {
    const num = (n) => `<shadow type="math_number"><field name="NUM">${n}</field></shadow>`;
    const numBlock = (n) => `<block type="math_number"><field name="NUM">${n}</field></block>`;
    const text = (t) => `<shadow type="text"><field name="TEXT">${t}</field></shadow>`;
    const state = (s) => `<block type="io_digital_state"><field name="STATE">${s}</field></block>`;
    const getVar = (v) => `<block type="variables_get"><field name="VAR">${v}</field></block>`;
    const delay = (ms, next = '') => `<block type="time_delay"><value name="DELAY_TIME_MILI">${num(ms)}</value>${next ? `<next>${next}</next>` : ''}</block>`;
    const pinMode = (pin, mode, next = '') => `<block type="io_pinmode_num"><field name="MODE">${mode}</field><value name="PIN">${numBlock(pin)}</value>${next ? `<next>${next}</next>` : ''}</block>`;
    const digitalWrite = (pin, s, next = '') => `<block type="io_digitalwrite_num"><value name="PIN">${numBlock(pin)}</value><value name="STATE">${state(s)}</value>${next ? `<next>${next}</next>` : ''}</block>`;
    const print = (valueXml, next = '') => `<block type="serial_print"><value name="CONTENT">${valueXml}</value>${next ? `<next>${next}</next>` : ''}</block>`;
    const setup = (baud, body = '') => `<block type="arduino_setup" x="30" y="30"><field name="BAUD_RATE">${baud}</field>${body ? `<statement name="SETUP">${body}</statement>` : ''}</block>`;
    const loop = (body) => `<block type="arduino_loop" x="30" y="260"><statement name="LOOP">${body}</statement></block>`;
    const xml = (...blocks) => `<xml xmlns="https://developers.google.com/blockly/xml">${blocks.join('')}</xml>`;
    const motor = (m, dir, next = '') => `<block type="l298n_set_direction"><field name="VAR">car</field><field name="MOTOR_CHOICE">${m}</field><field name="DIRECTION">${dir}</field>${next ? `<next>${next}</next>` : ''}</block>`;
    const speed = (m, v, next = '') => `<block type="l298n_set_speed"><field name="VAR">car</field><field name="MOTOR_CHOICE">${m}</field><value name="SPEED">${num(v)}</value>${next ? `<next>${next}</next>` : ''}</block>`;

    window.EXOBLOCKS_EXAMPLES = [
        {
            id: 'blink',
            title: 'Blink',
            description: 'Turns the built-in LED on pin 13 on and off every half second.',
            xml: xml(
                setup(9600, pinMode(13, 'OUTPUT')),
                loop(digitalWrite(13, 'HIGH', delay(500, digitalWrite(13, 'LOW', delay(500)))))
            )
        },
        {
            id: 'button_led',
            title: 'Button and LED',
            description: 'Lights the LED on pin 13 while a button between pin 2 and GND is pressed.',
            xml: xml(
                setup(9600, pinMode(2, 'INPUT_PULLUP', pinMode(13, 'OUTPUT'))),
                loop(`<block type="logic_if_else">
                    <value name="IF"><block type="logic_compare"><field name="OP">EQ</field>
                        <value name="A"><block type="io_digitalread_num"><value name="PIN">${numBlock(2)}</value></block></value>
                        <value name="B">${state('LOW')}</value></block></value>
                    <statement name="DO">${digitalWrite(13, 'HIGH')}</statement>
                    <statement name="ELSE">${digitalWrite(13, 'LOW')}</statement>
                </block>`)
            )
        },
        {
            id: 'dimmer',
            title: 'Potentiometer dimmer',
            description: 'A potentiometer on A0 sets the brightness of an LED on pin 9 and prints the value.',
            xml: xml(
                setup(9600),
                loop(`<block type="variables_set"><field name="TYPE">int</field><field name="VAR">level</field>
                    <value name="VALUE"><block type="math_map">
                        <value name="VALUE"><block type="io_analogread_num"><value name="PIN"><block type="io_analog_pin"><field name="PIN">A0</field></block></value></block></value>
                        <value name="FROM_LOW">${num(0)}</value><value name="FROM_HIGH">${num(1023)}</value>
                        <value name="TO_LOW">${num(0)}</value><value name="TO_HIGH">${num(255)}</value>
                    </block></value>
                    <next><block type="io_pwm_write"><value name="PIN">${numBlock(9)}</value><value name="VALUE">${getVar('level')}</value>
                    <next>${print(getVar('level'), delay(50))}</next></block></next>
                </block>`)
            )
        },
        {
            id: 'servo_sweep',
            title: 'Servo sweep',
            description: 'Sweeps a servo on pin 9 from 0 to 180 degrees and back.',
            xml: xml(
                setup(9600, `<block type="servo_attach"><field name="SERVO_VAR">arm</field><field name="PIN">9</field></block>`),
                loop(`<block type="controls_for"><field name="VAR">angle</field>
                        <value name="FROM">${num(0)}</value><value name="TO">${num(180)}</value><value name="BY">${num(5)}</value>
                        <statement name="DO"><block type="servo_write"><field name="SERVO_VAR">arm</field><value name="DEGREE">${getVar('angle')}</value><next>${delay(30)}</next></block></statement>
                    <next><block type="controls_for"><field name="VAR">angle</field>
                        <value name="FROM">${num(180)}</value><value name="TO">${num(0)}</value><value name="BY">${num(5)}</value>
                        <statement name="DO"><block type="servo_write"><field name="SERVO_VAR">arm</field><value name="DEGREE">${getVar('angle')}</value><next>${delay(30)}</next></block></statement>
                    </block></next>
                </block>`)
            )
        },
        {
            id: 'night_light',
            title: 'Night light',
            description: 'Turns on an LED on pin 13 when the light sensor on A0 reads dark.',
            xml: xml(
                setup(9600, pinMode(13, 'OUTPUT')),
                loop(`<block type="logic_if_else">
                    <value name="IF"><block type="sensor_light_condition"><field name="STATE">DARK</field><field name="PIN">A0</field></block></value>
                    <statement name="DO">${digitalWrite(13, 'HIGH')}</statement>
                    <statement name="ELSE">${digitalWrite(13, 'LOW')}</statement>
                    <next>${delay(100)}</next>
                </block>`)
            )
        },
        {
            id: 'obstacle_robot',
            title: 'Obstacle-avoiding robot',
            description: 'Drives forward with an L298N and turns away when the ultrasonic sensor sees something closer than 20 cm.',
            xml: xml(
                setup(9600, `<block type="sensor_ultrasonic_init"><field name="SONAR_VAR">eyes</field><field name="TRIG_PIN">10</field><field name="ECHO_PIN">11</field><field name="MAX_DIST">200</field>
                    <next><block type="l298n_attach"><field name="VAR">car</field><field name="ENA">5</field><field name="IN1">4</field><field name="IN2">7</field><field name="ENB">6</field><field name="IN3">8</field><field name="IN4">12</field></block></next></block>`),
                loop(`<block type="variables_set"><field name="TYPE">int</field><field name="VAR">distance</field>
                    <value name="VALUE"><block type="sensor_ultrasonic_read"><field name="SONAR_VAR">eyes</field></block></value>
                    <next>${print(getVar('distance'), `<block type="logic_if_else">
                        <value name="IF"><block type="logic_operation"><field name="OP">AND</field>
                            <value name="A"><block type="logic_compare"><field name="OP">GT</field><value name="A">${getVar('distance')}</value><value name="B">${numBlock(0)}</value></block></value>
                            <value name="B"><block type="logic_compare"><field name="OP">LT</field><value name="A">${getVar('distance')}</value><value name="B">${numBlock(20)}</value></block></value>
                        </block></value>
                        <statement name="DO">${speed('A', 180, speed('B', 180, motor('A', 'BACKWARD', motor('B', 'BACKWARD', delay(400, motor('A', 'FORWARD', delay(300)))))))}</statement>
                        <statement name="ELSE">${speed('A', 200, speed('B', 200, motor('A', 'FORWARD', motor('B', 'FORWARD'))))}</statement>
                        <next>${delay(50)}</next>
                    </block>`)}</next>
                </block>`)
            )
        },
        {
            id: 'thermometer',
            title: 'Thermometer (DHT11)',
            description: 'Prints the temperature and humidity from a DHT11 on pin 4 every two seconds. Open the Serial Monitor at 9600 baud.',
            xml: xml(
                setup(9600),
                loop(`<block type="serial_print"><field name="NEW_LINE">FALSE</field><value name="CONTENT">${text('Temperature (C): ')}</value>
                    <next>${print(`<block type="sensor_dht"><field name="MODEL">DHT11</field><field name="PIN">4</field><field name="VALUE">TEMP_C</field></block>`,
                    `<block type="serial_print"><field name="NEW_LINE">FALSE</field><value name="CONTENT">${text('Humidity (%): ')}</value>
                    <next>${print(`<block type="sensor_dht"><field name="MODEL">DHT11</field><field name="PIN">4</field><field name="VALUE">HUMIDITY</field></block>`, delay(2000))}</next></block>`)}</next></block>`)
            )
        },
        {
            id: 'plant_monitor',
            title: 'Plant watering alert',
            description: 'Lights the LED on pin 13 when the soil sensor on A0 reads below 30% moisture, and prints the value.',
            xml: xml(
                setup(9600, pinMode(13, 'OUTPUT')),
                loop(`<block type="variables_set"><field name="TYPE">int</field><field name="VAR">moisture</field>
                    <value name="VALUE"><block type="sensor_soil_moisture"><field name="PIN">A0</field><field name="UNIT">PERCENT</field></block></value>
                    <next>${print(getVar('moisture'), `<block type="logic_if_else">
                        <value name="IF"><block type="logic_compare"><field name="OP">LT</field><value name="A">${getVar('moisture')}</value><value name="B">${numBlock(30)}</value></block></value>
                        <statement name="DO">${digitalWrite(13, 'HIGH')}</statement>
                        <statement name="ELSE">${digitalWrite(13, 'LOW')}</statement>
                        <next>${delay(1000)}</next>
                    </block>`)}</next>
                </block>`)
            )
        },
        {
            id: 'motion_alarm',
            title: 'Motion alarm',
            description: 'A PIR sensor on pin 7 turns on the LED on pin 13 and prints a message when it sees movement.',
            xml: xml(
                setup(9600, pinMode(13, 'OUTPUT')),
                loop(`<block type="logic_if_else">
                    <value name="IF"><block type="sensor_pir"><field name="PIN">7</field></block></value>
                    <statement name="DO">${digitalWrite(13, 'HIGH', print(text('Motion!'), delay(500)))}</statement>
                    <statement name="ELSE">${digitalWrite(13, 'LOW')}</statement>
                </block>`)
            )
        },
        {
            id: 'ir_remote',
            title: 'IR remote codes',
            description: 'Prints the code of each button you press on an IR remote (receiver on pin 11). Open the Serial Monitor at 9600 baud.',
            xml: xml(
                setup(9600),
                loop(`<block type="controls_if">
                    <value name="IF0"><block type="sensor_ir_remote_received"><field name="PIN">11</field></block></value>
                    <statement name="DO0"><block type="serial_print"><field name="NEW_LINE">FALSE</field><value name="CONTENT">${text('Button code: ')}</value>
                        <next>${print('<block type="sensor_ir_remote_code"></block>')}</next></block></statement>
                </block>`)
            )
        },
        {
            id: 'line_follower',
            title: 'Line follower',
            description: 'Two line sensors (left on pin 2, right on pin 3) steer an L298N robot along a black line.',
            xml: xml(
                setup(9600, `<block type="l298n_attach"><field name="VAR">car</field><field name="ENA">5</field><field name="IN1">4</field><field name="IN2">7</field><field name="ENB">6</field><field name="IN3">8</field><field name="IN4">12</field></block>`),
                loop(`<block type="logic_if_else">
                    <value name="IF"><block type="sensor_line"><field name="PIN">2</field><field name="COLOR">BLACK</field></block></value>
                    <statement name="DO">${speed('A', 0, speed('B', 160, motor('B', 'FORWARD')))}</statement>
                    <statement name="ELSE"><block type="logic_if_else">
                        <value name="IF"><block type="sensor_line"><field name="PIN">3</field><field name="COLOR">BLACK</field></block></value>
                        <statement name="DO">${speed('A', 160, speed('B', 0, motor('A', 'FORWARD')))}</statement>
                        <statement name="ELSE">${speed('A', 160, speed('B', 160, motor('A', 'FORWARD', motor('B', 'FORWARD'))))}</statement>
                    </block></statement>
                </block>`)
            )
        },
        {
            id: 'serial_counter',
            title: 'Serial counter',
            description: 'Counts up once a second and prints the number. Open the Serial Monitor at 9600 baud to watch it.',
            xml: xml(
                setup(9600, `<block type="variables_set"><field name="TYPE">long</field><field name="VAR">count</field><value name="VALUE">${numBlock(0)}</value></block>`),
                loop(`<block type="serial_print"><field name="NEW_LINE">FALSE</field><value name="CONTENT">${text('Count: ')}</value>
                    <next>${print(getVar('count'), `<block type="variables_change"><field name="VAR">count</field><value name="DELTA">${num(1)}</value><next>${delay(1000)}</next></block>`)}</next></block>`)
            )
        }
    ];
})();
