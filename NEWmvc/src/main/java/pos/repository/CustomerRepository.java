package pos.repository;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pos.domain.Customer;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    @Query("""
            select c from Customer c
            where lower(c.name) like lower(concat('%', :q, '%'))
               or lower(c.city) like lower(concat('%', :q, '%'))
               or c.phone like concat('%', :q, '%')
            """)
    Page<Customer> search(@Param("q") String q, Pageable pageable);

    List<Customer> findAllByOrderByNameAsc();
}
