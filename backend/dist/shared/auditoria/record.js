import { auditoriaEntradas } from '../database/schema/index.js';
import { newId } from '../ids.js';
export async function recordAuditoria(db, input) {
    await db.insert(auditoriaEntradas).values({
        id: newId(),
        entidade: input.entidade,
        entidadeId: input.entidadeId,
        acao: input.acao,
        campos: input.campos,
    });
}
