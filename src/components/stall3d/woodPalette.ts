import { colors } from "./config";
import { woodPBR, type WoodMapMode } from "./textures";

export function stallWoodSet(repeat: [number, number] = [1, 1], maps: WoodMapMode = "all") {
  return woodPBR(colors.wood, 7, repeat, 7, false, 384, maps);
}

export function lightWoodSet(repeat: [number, number] = [1, 1], maps: WoodMapMode = "all") {
  return woodPBR(colors.woodLight, 5, repeat, 29, true, 512, maps);
}

export function darkWoodSet(maps: WoodMapMode = "color+bump", repeat: [number, number] = [1, 1]) {
  return woodPBR(colors.woodDark, 3, repeat, 37, false, 256, maps);
}

export function boatWoodSet() {
  return woodPBR("#e8d0a2", 3, [1, 1], 131, false, 256, "color");
}
