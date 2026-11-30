// Junta o banco de questões de todas as áreas e acrescenta a área em cada questão.
import fund from '../data/q-fund.js?v=dev';
import metro from '../data/q-metro.js?v=dev';
import calc from '../data/q-calc.js?v=dev';
import motor from '../data/q-motor.js?v=dev';
import inj from '../data/q-inj.js?v=dev';
import elet from '../data/q-elet.js?v=dev';
import carga from '../data/q-carga.js?v=dev';
import ilum from '../data/q-ilum.js?v=dev';
import conf from '../data/q-conf.js?v=dev';
import redes from '../data/q-redes.js?v=dev';
import freios from '../data/q-freios.js?v=dev';
import susp from '../data/q-susp.js?v=dev';
import trans from '../data/q-trans.js?v=dev';
import hib from '../data/q-hib.js?v=dev';
import ssma from '../data/q-ssma.js?v=dev';
import gestao from '../data/q-gestao.js?v=dev';
import insp from '../data/q-insp.js?v=dev';

const PARTES = { fund, metro, calc, motor, inj, elet, carga, ilum, conf, redes, freios, susp, trans, hib, ssma, gestao, insp };

export const BANCO = Object.entries(PARTES).flatMap(([a, lista]) => lista.map((q) => ({ ...q, a })));

export const POR_ID = new Map(BANCO.map((q) => [q.id, q]));
