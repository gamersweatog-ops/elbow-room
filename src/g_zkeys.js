/* What each big button says. */
for (const [k, b] of Object.entries({
  tug: 'Pull!', quickdraw: 'Draw!', sumo: 'Dash', tanks: 'Fire', stars: 'Thrust', soccer: 'Run', slots: 'Gas', potato: 'Throw', beam: 'Jump', freeze: 'Run', cliff: 'Gas', joust: 'Flap', roadhop: 'Hop', snap: 'Slap!',
  sprint: 'Run!', flap: 'Flap', hurdles: 'Jump', gravity: 'Flip', copter: 'Rise', tower: 'Drop', knives: 'Throw', dial: 'Stop!', pump: 'Pump', blindtimer: 'Stop!', hoops: 'Shoot', darts: 'Throw', archery: 'Shoot',
  blast: 'Bomb', volley: 'Jump',
})) BY[k].b = b;
