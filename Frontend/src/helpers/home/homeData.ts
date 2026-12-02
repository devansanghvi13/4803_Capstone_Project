import { saveStoreProfile } from '../settings/storeProfile';
import { getStoreDetails } from './storeDataAPI';
import { getWeather, type WeatherForecast } from './weatherAPI';

type HomeData = { weather?: WeatherForecast };

export function createHomeDataLoader() {
  let controller: AbortController | undefined;
  let storeRequest: ReturnType<typeof getStoreDetails> | undefined;
  let weatherRequest: ReturnType<typeof getWeather> | undefined;
  let loadedData: HomeData | undefined;

  async function load() {
    if (loadedData) return loadedData;
    controller ??= new AbortController();
    const { signal } = controller;

    // Keep the in-flight promises as well as successful results.
    storeRequest ??= getStoreDetails(signal)
      .then((store) => {
        signal.throwIfAborted();
        saveStoreProfile(store);
        return store;
      })
      .catch((error) => {
        if (!signal.aborted) storeRequest = undefined;
        throw error;
      });

    const { store_lat: latitude, store_lon: longitude } = await storeRequest;
    signal.throwIfAborted();
    if (!latitude || !longitude) {
      loadedData = {};
      return loadedData;
    }

    weatherRequest ??= getWeather(latitude, longitude, signal).catch((error) => {
      if (!signal.aborted) weatherRequest = undefined;
      throw error;
    });
    const weather = await weatherRequest;
    signal.throwIfAborted();
    loadedData = { weather };
    return loadedData;
  }

  function cancel() {
    controller?.abort();
    controller = undefined;
    storeRequest = undefined;
    weatherRequest = undefined;
    loadedData = undefined;
  }

  return { load, cancel, getLoadedData: () => loadedData };
}
