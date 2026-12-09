-- 0021: 자동 정리 시각을 한국 시간 새벽 4시(19:00 UTC)로 옮긴다. 같은 이름으로 다시 등록하면 일정만 바뀐다.
select cron.schedule('promptfit-retention-purge', '0 19 * * *', 'select private.run_retention_purge()');
