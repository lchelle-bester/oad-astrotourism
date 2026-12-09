import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: 'gwz91d96',
    dataset: 'production'
  },
  deployment: {
    appId: 'tqhacm22r2l6kntumb2skxki',
    /**
     *
     * Enable auto-updates for studios.
     * Learn more at https://www.sanity.io/docs/studio/latest-version-of-sanity#k47faf43faf56
     */
    autoUpdates: true,
  },
})
