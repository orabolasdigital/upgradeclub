import fs from 'fs';
import * as cheerio from 'cheerio';
import { db } from './src/lib/firebase'; // This might not work in node script. I will use firebase-admin.
