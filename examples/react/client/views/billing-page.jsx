import { useView } from '@nav-router/react';

export const BillingPage = () => {
  const { data, params } = useView('billing');
  return (
    <section className='page'>
      <h3>Invoices for {params.org}</h3>
      <ul className='list'>
        {data.invoices.map((invoice) => <li key={invoice.id}>{invoice.id} · {invoice.total}</li>)}
      </ul>
    </section>
  );
};
