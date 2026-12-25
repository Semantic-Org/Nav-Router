export const BillingPage = ({ data, params }) => (
  <section className='page'>
    <h3>Invoices for {params.org}</h3>
    <ul className='list'>
      {data.invoices.map((invoice) => <li key={invoice.id}>{invoice.id} · {invoice.total}</li>)}
    </ul>
  </section>
);
