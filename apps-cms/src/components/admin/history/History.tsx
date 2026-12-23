import type { AdminViewServerProps } from 'payload'
import React from 'react'
import { isSuper } from '../../../access/roles'
import { Table } from '../list/Table'
import { Heading, Screen } from '../ui/Screen'

/** LOG-2 and STAFF-4: read only, for super admins. */
export const History = (props: AdminViewServerProps) => (
  <Screen allowed={isSuper} props={props}>
    {async (req) => (
      <React.Fragment>
        <Heading intro="Who changed what, and when. Only super admins can see this." title="Change history" />
        <Table
          base={`${req.payload.config.routes.admin}/history`}
          collection="change-history"
          empty={
            <section className="kv-card kv-empty">
              <p>No changes recorded yet.</p>
            </section>
          }
          noun="change history"
          query={(props.searchParams || {}) as Record<string, string>}
          req={req}
        />
      </React.Fragment>
    )}
  </Screen>
)
