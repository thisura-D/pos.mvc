package pos.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pos.domain.OrderLine;

public interface OrderLineRepository extends JpaRepository<OrderLine, Long> {

    boolean existsByItemId(Long itemId);
}
