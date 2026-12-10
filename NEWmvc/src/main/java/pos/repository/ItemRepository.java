package pos.repository;

import jakarta.persistence.LockModeType;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pos.domain.Item;

public interface ItemRepository extends JpaRepository<Item, Long> {

    @Query("""
            select i from Item i
            where lower(i.code) like lower(concat('%', :q, '%'))
               or lower(i.description) like lower(concat('%', :q, '%'))
            """)
    Page<Item> search(@Param("q") String q, Pageable pageable);

    List<Item> findAllByOrderByDescriptionAsc();

    @Query("select i from Item i where i.qtyOnHand <= i.reorderLevel order by i.qtyOnHand asc")
    List<Item> findLowStock();

    boolean existsByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCaseAndIdNot(String code, Long id);

    /** Row-locks the items so two tills can't sell the same last unit. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Item i where i.id in :ids order by i.id")
    List<Item> findAllForUpdate(@Param("ids") List<Long> ids);
}
