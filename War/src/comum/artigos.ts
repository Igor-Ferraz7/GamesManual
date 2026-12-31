import { lista, territorio } from './tabuleiro'

// Só português: "na Polônia", "no Brasil", "em Cuba".
const A = new Set('groenlandia california venezuela argentina islandia inglaterra suecia alemanha franca polonia argelia africadosul siberia mongolia china india novaguine australia'.split(' '))
const O = new Set('alasca mackenzie labrador mexico peru brasil egito sudao congo orientemedio aral vietna japao'.split(' '))

const com = (a: string, o: string, nada: string) => (id: string) =>
  `${A.has(id) ? a : O.has(id) ? o : nada}${territorio(id).nome}`

export const em = com('na ', 'no ', 'em ')
export const de = com('da ', 'do ', 'de ')
export const por = com('pela ', 'pelo ', 'por ')
export const para = com('para a ', 'para o ', 'para ')
export const o = com('a ', 'o ', '')
export const O_ = com('A ', 'O ', '')
export const ouPor = (ids: string[]) => lista(ids.map(por), 'ou')
/** "encostar em": "na Polônia". Mesmo que `em`, com vários: "na Índia e no Aral". */
export const eEm = (ids: string[]) => lista(ids.map(em))

export const plural = (n: number, um: string, muitos: string) => `${n} ${n === 1 ? um : muitos}`
export const exercitos = (n: number) => plural(n, 'exército', 'exércitos')
export const avioes = (n: number) => plural(n, 'avião', 'aviões')
