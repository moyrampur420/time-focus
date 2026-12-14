import type { Reward } from '../types';

export function getRewardImages(reward: Reward): string[] {
  if (reward.images?.length) return reward.images;
  if (reward.imageDataUrl) return [reward.imageDataUrl];
  return [];
}

export function normalizeReward(reward: Reward): Reward {
  const images = getRewardImages(reward);
  return {
    title: reward.title,
    description: reward.description,
    images,
  };
}
