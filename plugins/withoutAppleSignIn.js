const { withEntitlementsPlist } = require('expo/config-plugins');

/**
 * Login er skjult (LOGIN_ENABLED i src/cloud.ts), så appen skal ikke bede Apple om "Log ind med Apple".
 * Expo tilføjer selv tilladelsen, når expo-apple-authentication er installeret. Fjern dette tillæg
 * fra app.json, når login åbnes.
 */
module.exports = (config) =>
  withEntitlementsPlist(config, (c) => {
    delete c.modResults['com.apple.developer.applesignin'];
    return c;
  });
