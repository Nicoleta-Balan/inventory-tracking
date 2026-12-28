/**
 * Data access: the only module that touches the JSON files. Each file holds one array.
 * The app makes two stores with it, one for items.json and one for users.json.
 * To move to MongoDB, replace this module and keep readAll() and change().
 */
const fs = require('node:fs/promises');
const path = require('node:path');

function createJsonStore(filePath) {
  // The last change in the queue. Every new change waits for it.
  let queue = Promise.resolve();

  async function readAll() {
    try {
      return JSON.parse(await fs.readFile(filePath, 'utf8'));
    } catch (error) {
      if (error.code === 'ENOENT') return []; // first run: no file yet
      throw error;
    }
  }

  /** Writes to a temporary file and renames it, so a crash cannot leave a half-written file. */
  async function writeAll(rows) {
    const temporaryPath = `${filePath}.tmp`;
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(temporaryPath, `${JSON.stringify(rows, null, 2)}\n`);
    await fs.rename(temporaryPath, filePath);
  }

  /**
   * Reads the array, lets `edit` modify it, then saves it.
   * Returns what `edit` returned. If `edit` throws, nothing is saved.
   */
  function change(edit) {
    const result = queue.then(async () => {
      const rows = await readAll();
      const output = edit(rows);
      await writeAll(rows);
      return output;
    });
    queue = result.catch(() => {}); // a failed change must not block the next ones
    return result;
  }

  return { readAll, change };
}

module.exports = { createJsonStore };
