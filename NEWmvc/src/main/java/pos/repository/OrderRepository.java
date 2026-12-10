package pos.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pos.domain.CustomerOrder;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long> {

    @EntityGraph(attributePaths = "customer")
    @Query(value = """
            select o from CustomerOrder o left join o.customer c
            where :q = ''
               or o.id = :id
               or lower(c.name) like lower(concat('%', :q, '%'))
            """,
            countQuery = """
            select count(o) from CustomerOrder o left join o.customer c
            where :q = ''
               or o.id = :id
               or lower(c.name) like lower(concat('%', :q, '%'))
            """)
    Page<CustomerOrder> search(@Param("q") String q, @Param("id") Long id, Pageable pageable);

    @EntityGraph(attributePaths = {"customer", "lines"})
    Optional<CustomerOrder> findWithLinesById(Long id);

    @EntityGraph(attributePaths = "customer")
    List<CustomerOrder> findTop5ByOrderByOrderDateDesc();

    List<CustomerOrder> findTop10ByCustomerIdOrderByOrderDateDesc(Long customerId);

    boolean existsByCustomerId(Long customerId);

    @Query("select coalesce(sum(o.total), 0) from CustomerOrder o where o.orderDate >= :from and o.orderDate < :to")
    BigDecimal sumTotalBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    long countByOrderDateGreaterThanEqualAndOrderDateLessThan(LocalDateTime from, LocalDateTime to);
}
