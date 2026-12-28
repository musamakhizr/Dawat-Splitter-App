import { loadData } from './data/dawatRepository';
import { createStore } from './kit/data/createStore';

export const { DataProvider, useData } = createStore(loadData);
