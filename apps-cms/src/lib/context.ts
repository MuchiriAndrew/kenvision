import type { PayloadRequest } from 'payload'

/** The same request with something added for the hooks of one operation, so it cannot reach the next one. */
export const withContext = (req: PayloadRequest, context: Record<string, unknown>) =>
  ({ ...req, headers: req.headers, context: { ...req.context, ...context } }) as PayloadRequest

/** Runs everything or nothing. Rows can be locked with `lock`, so two people cannot do the same thing twice. */
export async function inTransaction<T>(
  req: PayloadRequest,
  work: (tx: PayloadRequest, lock: (table: string, id: unknown) => Promise<void>) => Promise<T>,
): Promise<T> {
  const db = req.payload.db as any
  const transactionID = await db.beginTransaction()
  if (transactionID == null) throw new Error('Database transactions are required')
  const tx = { ...req, headers: req.headers, transactionID } as PayloadRequest
  try {
    const { sql } = await import('@payloadcms/db-postgres')
    const lock = async (table: string, id: unknown) => {
      await db.sessions[transactionID].db.execute(
        sql`SELECT id FROM ${sql.identifier(table)} WHERE id = ${id} FOR UPDATE`,
      )
    }
    const result = await work(tx, lock)
    await db.commitTransaction(transactionID)
    return result
  } catch (error) {
    await db.rollbackTransaction(transactionID)
    throw error
  }
}
