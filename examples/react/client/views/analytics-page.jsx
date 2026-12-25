import { useView } from '@nav-router/react';

export default () => {
  const { data } = useView('analytics');
  return (
    <section className='page'>
      <h3>Analytics for {data.org}</h3>
      <dl className='stats'>
        <dt>Latency</dt>
        <dd>{data.latency}</dd>
        <dt>Uptime</dt>
        <dd>{data.uptime}</dd>
      </dl>
    </section>
  );
};
