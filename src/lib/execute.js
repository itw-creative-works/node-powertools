import { spawn } from 'child_process';

export function execute(cmd, options, setupCallback) {
  options = options || {};
  options.log = typeof options.log === 'undefined' ? false : options.log;
  options.debug = typeof options.debug === 'undefined' ? false : options.debug;

  options.config = options.config || {};
  options.config.stdio = options.config.stdio || (options.log ? 'inherit' : 'pipe');
  options.config.shell = typeof options.config.shell === 'undefined' ? true : options.config.shell;

  return new Promise(function (resolve, reject) {
    if (options.debug) {
      console.log('Running command', cmd);
    }

    const child = spawn(cmd, options.config);

    let output = '';
    let errorOutput = '';

    if (child.stdout) {
      child.stdout.on('data', function (data) {
        output += data.toString();
      });
    }

    if (child.stderr) {
      child.stderr.on('data', function (data) {
        errorOutput += data.toString();
      });
    }

    child.on('error', function (e) {
      if (options.debug) {
        console.error('Error running command', cmd, e);
      }
    });

    child.on('close', function (code) {
      if (options.debug) {
        console.error('Command completed with exit code', code, errorOutput);
      }

      if (code !== 0) {
        return reject(new Error(errorOutput || ('Command failed with exit code ' + code)));
      }
      return resolve(output);
    });

    if (typeof setupCallback === 'function') {
      setupCallback(child);
    }
  });
}
