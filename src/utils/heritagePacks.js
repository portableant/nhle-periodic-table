import { FALLBACK_NHLE_DATASET } from './fallbackDataset.js';
import nationalAtlasPack from '../data/packs/national-atlas.json';
import childrensFavouritesPack from '../data/packs/childrens-favourites.json';
import booksFilmTvPack from '../data/packs/books-film-tv.json';
import holidaymakersTravelsPack from '../data/packs/holidaymakers-travels.json';
import spookyMysteriousPack from '../data/packs/spooky-mysterious.json';
import hiddenGemsRiskPack from '../data/packs/hidden-gems-risk.json';

// All 15 UNESCO World Heritage Jewels — ALWAYS retained in every pack & live/custom load
const WHS_MAP = new Map();
for (const rec of [...FALLBACK_NHLE_DATASET, ...nationalAtlasPack]) {
  if (rec.designation === 'WHS') {
    WHS_MAP.set(rec.listEntry, rec);
  }
}

export const UNESCO_WHS_JEWELS = Array.from(WHS_MAP.values());
export const PACK_TARGET_SIZE = 100;

export const HERITAGE_PACKS = [
  {
    id: 'national-atlas',
    name: 'National Heritage Atlas',
    shortName: 'National Atlas',
    tagline: 'All 78 original sites + live NHLE gems balanced across all 8 columns (15 WHS retained)',
    accentHex: '#4f46e5',
    badgeClass: 'from-indigo-600 to-purple-600',
    records: nationalAtlasPack,
  },
  {
    id: 'childrens-favourites',
    name: "Children's Favourites & Family Days",
    shortName: "Children's Favourites",
    tagline: 'Castles, zoos, space telescopes, shipwrecks, boat lifts, flint mines & hillforts',
    accentHex: '#059669',
    badgeClass: 'from-emerald-500 to-teal-600',
    records: childrensFavouritesPack,
  },
  {
    id: 'books-film-tv',
    name: 'Featured in Books, Film & TV',
    shortName: 'Books, Film & TV',
    tagline: 'Harry Potter, Dracula, Jane Austen, Agatha Christie, Enid Blyton, Shakespeare & Bridgerton',
    accentHex: '#be123c',
    badgeClass: 'from-rose-600 to-pink-600',
    records: booksFilmTvPack,
  },
  {
    id: 'holidaymakers-travels',
    name: "Holidaymakers' Great British Travels",
    shortName: "Holidaymakers' Travels",
    tagline: 'Seaside piers, lighthouses, golden crescents, scenic viaducts, tidal islands & gardens',
    accentHex: '#0284c7',
    badgeClass: 'from-sky-500 to-cyan-600',
    records: holidaymakersTravelsPack,
  },
  {
    id: 'spooky-mysterious',
    name: 'Spooky, Mysterious & Haunted England',
    shortName: 'Spooky & Mysterious',
    tagline: 'Neolithic tombs, Victorian catacombs, ruined abbeys, ghost villages, wrecks & bunkers',
    accentHex: '#7e22ce',
    badgeClass: 'from-purple-700 to-indigo-800',
    records: spookyMysteriousPack,
  },
  {
    id: 'hidden-gems-risk',
    name: 'Hidden Gems & Heritage Under Threat',
    shortName: 'Hidden Gems & At Risk',
    tagline: 'Endangered wonders, quirky architectural survivors, Art Deco jewels & secret tunnels',
    accentHex: '#d97706',
    badgeClass: 'from-amber-500 to-orange-600',
    records: hiddenGemsRiskPack,
  },
];

export function getHeritagePack(packId) {
  return HERITAGE_PACKS.find((p) => p.id === packId) || HERITAGE_PACKS[0];
}
