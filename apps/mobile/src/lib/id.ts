import { randomUUID } from 'expo-crypto';

/** A new random id. Safe to create offline; the server accepts client-made UUIDs. */
export const newId = () => randomUUID();
