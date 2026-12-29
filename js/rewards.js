/**
 * Achievements catalog linking exploration, puzzles, and boss mastery
 * to bonus coins and character skin unlocks.
 */
export const ACHIEVEMENTS = [
  {
    id: 'first-chamber',
    title: 'First Awakening',
    desc: 'Clear Chamber I: Sunlit Kiln Atrium',
    rewardCoins: 50,
    unlockSkin: 'fire',
    rewardLabel: 'Fire Skin + 50 Coins',
  },
  {
    id: 'resonance-master',
    title: 'Resonance Master',
    desc: 'Align the Golden Iris resonance puzzle',
    rewardCoins: 40,
    unlockSkin: 'ice',
    rewardLabel: 'Ice Skin + 40 Coins',
  },
  {
    id: 'mini-boss-vanquisher',
    title: 'Guardian Breaker',
    desc: 'Defeat any temple mini-boss',
    rewardCoins: 60,
    unlockSkin: 'thunder',
    rewardLabel: 'Thunder Skin + 60 Coins',
  },
  {
    id: 'untouched-artisan',
    title: 'Untouched Artisan',
    desc: 'Clear any chamber without retrying',
    rewardCoins: 75,
    unlockSkin: 'shadow',
    rewardLabel: 'Shadow Skin + 75 Coins',
  },
  {
    id: 'treasure-hunter',
    title: 'Treasure Hunter',
    desc: 'Earn 3 stars on any chamber',
    rewardCoins: 80,
    unlockSkin: 'nature',
    rewardLabel: 'Nature Skin + 80 Coins',
  },
  {
    id: 'sovereign-iris',
    title: 'Sovereign of the Iris',
    desc: 'Defeat Aurelia in Chamber X',
    rewardCoins: 200,
    unlockSkin: null,
    rewardLabel: '200 Bonus Coins',
  },
];

/**
 * Calculate 1-3 stars earned for a chamber clear based on performance:
 *  - 1 star: Chamber cleared
 *  - +1 star: All collectibles found OR resonance aligned
 *  - +1 star: Zero retries during the chamber attempt
 */
export function calculateChamberStars({ allCollected, resonanceUsed, retries }) {
  let stars = 1;
  if (allCollected || resonanceUsed) stars += 1;
  if (retries === 0) stars += 1;
  return Math.min(3, stars);
}

export function calculateCoinReward({ stars, shardsCollected, bossDefeated, miniBossesDefeated }) {
  return (
    25 +
    stars * 15 +
    shardsCollected * 10 +
    (bossDefeated ? 30 : 0) +
    miniBossesDefeated * 20
  );
}
