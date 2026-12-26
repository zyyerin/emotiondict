import '@testing-library/jest-dom';
import { TextEncoder, TextDecoder } from 'util';
import { randomUUID } from 'crypto';

Object.assign(globalThis, { TextEncoder, TextDecoder });
if (!globalThis.crypto) globalThis.crypto = {};
globalThis.crypto.randomUUID = randomUUID;
