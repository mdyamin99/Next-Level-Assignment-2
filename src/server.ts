import app from "./app";
import { initDB } from "./config/db";
import config from "./config/env";

const main = async () => {
  await initDB();
  app.listen(config.port, () => {
    console.log(`The Express server is running on the port ${config.port}`);
  });
};

main();
