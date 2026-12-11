package pos.service;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pos.domain.Customer;
import pos.domain.CustomerOrder;
import pos.repository.CustomerRepository;
import pos.repository.OrderRepository;

@Service
@Transactional(readOnly = true)
public class CustomerService {

    private final CustomerRepository customers;
    private final OrderRepository orders;

    public CustomerService(CustomerRepository customers, OrderRepository orders) {
        this.customers = customers;
        this.orders = orders;
    }

    public Page<Customer> search(String q, Pageable pageable) {
        return customers.search(q == null ? "" : q.trim(), pageable);
    }

    public List<Customer> findAll() {
        return customers.findAllByOrderByNameAsc();
    }

    public Customer get(Long id) {
        return customers.findById(id)
                .orElseThrow(() -> new NotFoundException("Customer " + id + " not found"));
    }

    public List<CustomerOrder> recentOrders(Long customerId) {
        return orders.findTop10ByCustomerIdOrderByOrderDateDesc(customerId);
    }

    @Transactional
    public Customer save(Customer customer) {
        return customers.save(customer);
    }

    @Transactional
    public void delete(Long id) {
        Customer customer = get(id);
        if (orders.existsByCustomerId(id)) {
            throw new BusinessException(customer.getName() + " has orders on record and can't be deleted.");
        }
        customers.delete(customer);
    }
}
