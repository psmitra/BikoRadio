import { getRadioOptions } from '../services/channels'
import { useAsyncData } from './useAsyncData'

/** The categories and languages to choose from when creating a channel: `{ data, status, reload }`. */
export const useRadioOptions = () => useAsyncData(getRadioOptions)
