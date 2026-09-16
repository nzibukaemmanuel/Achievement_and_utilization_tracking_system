const verifiedPackges = require("../whitelist.json");
const packageJSON = require("../package.json");

const { achievementUtilizationTrackingFrontend } = verifiedPackges;

const { dependencies, devDependencies } = packageJSON;

const whitelistJSON = {
  ...achievementUtilizationTrackingFrontend.dependencies,
  ...achievementUtilizationTrackingFrontend.devDependencies,
};

const unauthorizedDependencies = Object.keys({
  ...dependencies,
  ...devDependencies,
}).filter((packageName) => {
  return (
    !whitelistJSON[packageName] ||
    !whitelistJSON[packageName].includes(
      { ...dependencies, ...devDependencies }[packageName]
    )
  );
});

if (unauthorizedDependencies.length > 0) {
  console.error("Unauthorized dependencies found:", unauthorizedDependencies);
  process.exit(1);
} else {
  console.error("Package scan and validation done");
}
