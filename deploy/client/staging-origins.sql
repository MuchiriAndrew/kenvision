-- Run only on the isolated kenvision_staging database.
DO $$
DECLARE col record;
BEGIN
 FOR col IN SELECT table_name,column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND data_type IN ('text','character varying','jsonb','json') LOOP
 EXECUTE format('UPDATE %I SET %I = replace(replace(%I::text, %L, %L), %L, %L)::%s WHERE %I::text LIKE %L OR %I::text LIKE %L',col.table_name,col.column_name,col.column_name,'https://cms.kenvisiontechniks.com','https://staging-cms.kenvisiontechniks.com','https://kenvisiontechniks.com','https://staging.kenvisiontechniks.com',col.data_type,col.column_name,'%https://cms.kenvisiontechniks.com%',col.column_name,'%https://kenvisiontechniks.com%');
 END LOOP;
END $$;
