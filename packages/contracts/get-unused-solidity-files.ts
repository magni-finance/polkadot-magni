#!/usr/bin/env node_modules/.bin/ts-node
import fs from "fs";
import path from "path";
import * as glob from "glob";
import Bluebird from "bluebird";
import { red } from "ansi-colors";

const main = async () => {
  const files = glob.sync("contracts/**/*.sol");
  console.log("%s files detected", files.length);

  const allFiles = files.map((file) => path.join(__dirname, file));
  const findUsedCountMap: Record<string, number> = {};
  allFiles.forEach((file) => {
    if (file.includes("/vendor/")) return;
    findUsedCountMap[file] = 0;
  });

  await Bluebird.map(
    files,
    async (file) => {
      const absolutePathToFile = path.join(path.join(__dirname), file);
      if (absolutePathToFile.includes("/vendor/")) return;

      console.log("\n\nProcessing %s", file);

      const content = await fs.promises.readFile(file, "utf-8");
      // find `import "path/to/file.sol";`
      const matches1 = content.match(/import "(.*\.sol)";/g);
      // find `import {STH} from "path/to/file.sol";`
      const matches2 = content.match(/import {.*} from "(.*\.sol)";/g);

      const matches = [...(matches1 || []), ...(matches2 || [])];

      for (const match of matches) {
        const relativePathToImportedFile = match.split('"')[1];

        // skip if importing from node_modules or vendor
        if (relativePathToImportedFile.includes("@")) continue;

        const absolutePathToImportedFile = path.join(
          path.join(__dirname),
          path.dirname(file),
          relativePathToImportedFile,
        );

        findUsedCountMap[absolutePathToImportedFile] =
          (findUsedCountMap[absolutePathToImportedFile] ?? 0) + 1;

        if (!fs.existsSync(absolutePathToImportedFile)) {
          throw new Error(
            `File ${file} imports ${relativePathToImportedFile}(${absolutePathToImportedFile}) which is not found`,
          );
        }
      }
    },
    { concurrency: 1 },
  );

  for (const [file, count] of Object.entries(findUsedCountMap)) {
    if (count === 0) {
      console.log(red("UNUSED: %s"), file.replace(__dirname + "/", ""));
    }
  }
};

main()
  .then(() => {
    console.log("DONE");
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
