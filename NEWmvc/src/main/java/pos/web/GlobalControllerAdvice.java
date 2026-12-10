package pos.web;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.servlet.ModelAndView;
import pos.service.NotFoundException;

@ControllerAdvice
public class GlobalControllerAdvice {

    private final String shopName;
    private final String currency;

    public GlobalControllerAdvice(@Value("${app.shop-name}") String shopName,
                                  @Value("${app.currency}") String currency) {
        this.shopName = shopName;
        this.currency = currency;
    }

    @ModelAttribute("shopName")
    public String shopName() {
        return shopName;
    }

    @ModelAttribute("currency")
    public String currency() {
        return currency;
    }

    @ExceptionHandler(NotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ModelAndView notFound(NotFoundException ex) {
        ModelAndView mav = new ModelAndView("error/404");
        mav.addObject("message", ex.getMessage());
        mav.addObject("shopName", shopName);
        mav.addObject("currency", currency);
        return mav;
    }
}
