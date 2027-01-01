/**
 * @license
 * Arduino code generator for Structure blocks (setup/loop).
 */
'use strict';

if (typeof Blockly === 'undefined' || !Blockly.Arduino) {
    throw new Error('Blockly or Blockly.Arduino is not loaded!');
}

Blockly.Arduino.forBlock['arduino_setup'] = function(block) {
  var statements_setup = Blockly.Arduino.statementToCode(block, 'SETUP');
  console.log("Arduino Setup Generator - statements_setup:\n", statements_setup);
  // Code in the setup block is added to the setups_ dictionary.
  Blockly.Arduino.setups_['user_setup'] = statements_setup;
  var returnValue = '';
  console.log("Arduino Setup Generator - returning:", returnValue);
  return returnValue; // This block doesn't generate code directly into the loop
};

Blockly.Arduino.forBlock['arduino_loop'] = function(block) {
  var statements_loop = Blockly.Arduino.statementToCode(block, 'LOOP');
  // statementToCode() indents one level; finish() adds the indent for loop(),
  // so remove it here to line up with any other top-level code.
  var indent = Blockly.Arduino.INDENT || '  ';
  // Code in the loop block becomes the main content returned for the loop function.
  return statements_loop.split('\n').map(function(line) {
    return line.startsWith(indent) ? line.slice(indent.length) : line;
  }).join('\n');
};
