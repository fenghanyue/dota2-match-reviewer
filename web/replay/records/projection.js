// This projection matches the padded 2400x2259 7.42 artwork. Keep the
// established schematic coordinates if the replay build has no known map.
const dota742 = Object.freeze({
  image: 'assets/map.jpg',
  tiles: 'assets/map742/',
  label: '7.42 底图',
  project: (x, y) => [((2400 - 2259) / 2 + ((x - 7487) / 18322) * 2259) / 24, (1 - (y - 7693) / 18322) * 100]
});
function replayMap(replay, preview) {
  const build = replay?.mapBuild;
  if (/^dota_v705[3-7]$/.test(build) || (preview && build == null)) return dota742;
  return null;
}
const schematicPosition = dota742.project;
