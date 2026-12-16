export type TeaserFit = "match" | "universal" | "other";

export type RankedTeaser = {
  key: string;
  featured: boolean;
  fit: TeaserFit;
  rank: number;
};

const fitOrder: Record<TeaserFit, number> = { match: 0, universal: 1, other: 2 };

export function rankTeasers<T extends RankedTeaser>(
  items: T[],
  options: { personalizeVehicle: boolean; viewed: ReadonlySet<string> },
) {
  return [...items].sort((left, right) => {
    const viewedDelta = Number(options.viewed.has(left.key)) - Number(options.viewed.has(right.key));
    if (viewedDelta) return viewedDelta;
    if (options.personalizeVehicle) {
      const fitDelta = fitOrder[left.fit] - fitOrder[right.fit];
      if (fitDelta) return fitDelta;
    }
    if (left.featured !== right.featured) return left.featured ? -1 : 1;
    return left.rank - right.rank;
  });
}

export function vehicleFit(compatibleVehicleIds: string[], garageVehicleIds: ReadonlySet<string>): TeaserFit {
  if (!compatibleVehicleIds.length) return "universal";
  return compatibleVehicleIds.some((id) => garageVehicleIds.has(id)) ? "match" : "other";
}
