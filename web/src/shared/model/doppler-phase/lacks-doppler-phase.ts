const PLAIN_NAME = /\| (?:Gamma )?Doppler \([^)]+\)$/;

export const lacksDopplerPhase = (marketName: string): boolean => PLAIN_NAME.test(marketName);
