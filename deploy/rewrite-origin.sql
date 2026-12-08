DO $$
DECLARE col record;
BEGIN
 FOR col IN SELECT table_name,column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND data_type IN ('text','character varying','jsonb','json') LOOP
 EXECUTE format('UPDATE %I SET %I = replace(replace(replace(replace(%I::text, %L, %L), %L, %L), %L, %L), %L, %L)::%s WHERE %I::text LIKE %L OR %I::text LIKE %L',col.table_name,col.column_name,col.column_name,'http://localhost:3001','https://kenvision-cms.mkbuilds.live','http://127.0.0.1:3001','https://kenvision-cms.mkbuilds.live','http://localhost:3000','https://kenvision.mkbuilds.live','http://127.0.0.1:3000','https://kenvision.mkbuilds.live',col.data_type,col.column_name,'%localhost:300%',col.column_name,'%127.0.0.1:300%');
 END LOOP;
END $$;
